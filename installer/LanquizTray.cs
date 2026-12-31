// Lanquiz tray launcher for the installed Windows app.
// Lives next to node.exe, launcher.mjs, dist/ and src/ in the install folder.
// Starts the Node server with no console window, waits for it, opens the
// browser, and keeps a tray icon with Open / Quizzes folder / Quit.
// Built with the .NET Framework csc.exe (C# 5 syntax only).
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

static class Program
{
    static Mutex mutex;

    [STAThread]
    static void Main()
    {
        bool created;
        mutex = new Mutex(true, "LanquizTrayAppMutex", out created);
        if (!created)
        {
            OpenExisting();
            return;
        }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new TrayApp());
    }

    static string DataDir()
    {
        return Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "lanquiz-nodejs", "Data");
    }

    static string PortFile()
    {
        return Path.Combine(DataDir(), "port.txt");
    }

    public static void OpenExisting()
    {
        try
        {
            string file = PortFile();
            if (!File.Exists(file)) return;
            string port = File.ReadAllText(file).Trim();
            if (port.Length > 0) Process.Start("http://localhost:" + port);
        }
        catch { }
    }

    public static string GetDataDir() { return DataDir(); }
    public static string GetPortFile() { return PortFile(); }
}

class TrayApp : ApplicationContext
{
    readonly string appDir;
    readonly string dataDir;
    readonly string logPath;
    readonly NotifyIcon tray;
    readonly object logLock = new object();
    Process server;
    int port;
    volatile bool quitting;

    public TrayApp()
    {
        appDir = Path.GetDirectoryName(Application.ExecutablePath);
        dataDir = Program.GetDataDir();
        Directory.CreateDirectory(dataDir);
        logPath = Path.Combine(dataDir, "lanquiz.log");

        Icon icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        if (icon == null) icon = SystemIcons.Application;

        tray = new NotifyIcon();
        tray.Icon = icon;
        tray.Text = "Lanquiz - click to open";
        tray.Visible = true;

        ContextMenuStrip menu = new ContextMenuStrip();
        menu.Items.Add("Open Lanquiz", null, delegate { OpenBrowser(); });
        menu.Items.Add("Open quizzes folder", null, delegate { OpenDataFolder(); });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Quit Lanquiz", null, delegate { Quit(); });
        tray.ContextMenuStrip = menu;
        tray.MouseClick += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) OpenBrowser();
        };

        port = PickPort();
        StartServer();

        Thread waiter = new Thread(WaitForServer);
        waiter.IsBackground = true;
        waiter.Start();
    }

    void Log(string line)
    {
        try
        {
            lock (logLock)
            {
                File.AppendAllText(
                    logPath,
                    DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " " + line + "\r\n");
            }
        }
        catch { }
    }

    int PickPort()
    {
        for (int candidate = 8000; candidate <= 8010; candidate++)
        {
            TcpListener probe = null;
            try
            {
                probe = new TcpListener(IPAddress.Loopback, candidate);
                probe.Start();
                probe.Stop();
                return candidate;
            }
            catch
            {
                if (probe != null) { try { probe.Stop(); } catch { } }
            }
        }
        return 8000;
    }

    void StartServer()
    {
        ProcessStartInfo info = new ProcessStartInfo();
        info.FileName = Path.Combine(appDir, "node.exe");
        info.Arguments = "\"launcher.mjs\"";
        info.WorkingDirectory = appDir;
        info.UseShellExecute = false;
        info.CreateNoWindow = true;
        info.RedirectStandardOutput = true;
        info.RedirectStandardError = true;
        info.EnvironmentVariables["LANQUIZ_INSTALLED"] = "1";
        info.EnvironmentVariables["LANQUIZ_PORT"] = port.ToString();
        info.EnvironmentVariables["NODE_ENV"] = "production";
        info.EnvironmentVariables["NODE_OPTIONS"] =
            "--disable-warning=ExperimentalWarning --disable-warning=UNDICI-EHPA";
        info.EnvironmentVariables.Remove("ORIGIN");
        try { File.WriteAllText(logPath, ""); } catch { }

        server = new Process();
        server.StartInfo = info;
        server.EnableRaisingEvents = true;
        server.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e)
        {
            if (e.Data != null) Log(e.Data);
        };
        server.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e)
        {
            if (e.Data != null) Log("ERR " + e.Data);
        };
        server.Exited += delegate { OnServerExited(); };
        server.Start();
        server.BeginOutputReadLine();
        server.BeginErrorReadLine();
    }

    void WaitForServer()
    {
        for (int attempt = 0; attempt < 120 && !quitting; attempt++)
        {
            if (server.HasExited) return;
            try
            {
                HttpWebRequest request = (HttpWebRequest)WebRequest.Create(
                    "http://127.0.0.1:" + port + "/");
                request.Timeout = 1500;
                request.ReadWriteTimeout = 1500;
                using (HttpWebResponse response = (HttpWebResponse)request.GetResponse())
                {
                    if ((int)response.StatusCode < 500)
                    {
                        File.WriteAllText(Program.GetPortFile(), port.ToString());
                        OpenBrowser();
                        return;
                    }
                }
            }
            catch { }
            Thread.Sleep(500);
        }
    }

    void OnServerExited()
    {
        if (quitting) return;
        Log("Server process exited.");
        try { File.Delete(Program.GetPortFile()); } catch { }
        tray.BalloonTipTitle = "Lanquiz stopped";
        tray.BalloonTipText =
            "Lanquiz closed unexpectedly. Double-click the Lanquiz icon to start it again.";
        tray.ShowBalloonTip(5000);
        Thread.Sleep(4000);
        ExitApplication();
    }

    void OpenBrowser()
    {
        try
        {
            if (server != null && !server.HasExited)
            {
                Process.Start("http://localhost:" + port);
            }
            else
            {
                Program.OpenExisting();
            }
        }
        catch { }
    }

    void OpenDataFolder()
    {
        try { Process.Start("explorer.exe", "\"" + dataDir + "\""); } catch { }
    }

    void Quit()
    {
        quitting = true;
        try { File.Delete(Program.GetPortFile()); } catch { }
        StopServer();
        ExitApplication();
    }

    void StopServer()
    {
        try
        {
            if (server != null && !server.HasExited)
            {
                ProcessStartInfo kill = new ProcessStartInfo();
                kill.FileName = "taskkill.exe";
                kill.Arguments = "/PID " + server.Id + " /T /F";
                kill.UseShellExecute = false;
                kill.CreateNoWindow = true;
                Process.Start(kill).WaitForExit(5000);
                server.WaitForExit(3000);
            }
        }
        catch { }
    }

    void ExitApplication()
    {
        try
        {
            tray.Visible = false;
            tray.Dispose();
        }
        catch { }
        ExitThread();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && !quitting)
        {
            quitting = true;
            StopServer();
            try { tray.Visible = false; tray.Dispose(); } catch { }
        }
        base.Dispose(disposing);
    }
}
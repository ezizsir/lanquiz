// Builds the Windows installer (LanquizSetup-<version>.exe) for teachers:
//   1. npm run package       -> release/lanquiz-teacher (app + bundled node.exe)
//   2. compile Lanquiz.exe   -> tray launcher from installer/LanquizTray.cs
//   3. ISCC installer/lanquiz.iss -> release/LanquizSetup-<version>.exe
// Usage: npm run installer [-- --no-package]
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const args = new Set(process.argv.slice(2));
const windows = process.platform == "win32";
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));
const version = pkg.version;
const releaseDir = join(root, "release");
const packageDir = join(releaseDir, "lanquiz-teacher");
const stageDir = join(releaseDir, "installer-stage");

function findCompiler() {
  const candidates = [
    process.env["CSC"],
    join(
      process.env["SystemRoot"] || "C:\\Windows",
      "Microsoft.NET",
      "Framework64",
      "v4.0.30319",
      "csc.exe"
    ),
    join(
      process.env["SystemRoot"] || "C:\\Windows",
      "Microsoft.NET",
      "Framework",
      "v4.0.30319",
      "csc.exe"
    )
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) {
    throw new Error(
      "Could not find csc.exe (Windows .NET Framework compiler). Install .NET Framework 4.8 or set CSC=<path to csc.exe>."
    );
  }
  return found;
}

function findIscc() {
  const local = process.env["LOCALAPPDATA"] || "";
  const programFiles = process.env["ProgramFiles"] || "C:\\Program Files";
  const programFilesX86 =
    process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  const candidates = [
    process.env["ISCC"],
    join(local, "Programs", "Inno Setup 6", "ISCC.exe"),
    join(programFiles, "Inno Setup 6", "ISCC.exe"),
    join(programFilesX86, "Inno Setup 6", "ISCC.exe")
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) {
    throw new Error(
      "Could not find Inno Setup (ISCC.exe). Install Inno Setup 6 from https://jrsoftware.org/isdl.php or set ISCC=<path to ISCC.exe>."
    );
  }
  return found;
}

/**
 * @param {string} command
 * @param {string[]} commandArgs
 * @param {import("node:child_process").SpawnSyncOptions} [options]
 */
function run(command, commandArgs, options = {}) {
  console.log(`> ${command} ${commandArgs.join(" ")}`);
  const result = spawnSync(command, commandArgs, {
    cwd: root,
    stdio: "inherit",
    ...options
  });
  if (result.error) throw result.error;
  if (result.status != 0) {
    throw new Error(`Command failed (${result.status}): ${command}`);
  }
}

if (!windows) {
  console.error(
    "The installer is Windows-only. On Linux/macOS use `npm run package` instead."
  );
  process.exit(1);
}

const skipPackage = args.has("--no-package");
if (!skipPackage || !existsSync(join(packageDir, "node.exe"))) {
  run("node", ["scripts/package.mjs"]);
}

// Fresh staging folder: the packaged app, without portable data/storage
// folders (installed app keeps those in %LOCALAPPDATA%\lanquiz-nodejs\Data).
rmSync(stageDir, { force: true, recursive: true });
cpSync(packageDir, stageDir, {
  filter: (source) => {
    const relative = source.slice(packageDir.length);
    return (
      relative != "\\data" &&
      relative != "\\storage" &&
      relative != "/data" &&
      relative != "/storage"
    );
  },
  recursive: true
});

// Compile the tray launcher (no console window, icon + tray menu).
run(findCompiler(), [
  "/nologo",
  "/target:winexe",
  "/optimize+",
  "/win32icon:" + join(root, "installer", "lanquiz.ico"),
  "/r:System.Windows.Forms.dll",
  "/r:System.Drawing.dll",
  "/out:" + join(stageDir, "Lanquiz.exe"),
  join(root, "installer", "LanquizTray.cs")
]);

// Build the Inno Setup installer.
const iscc = findIscc();
run(iscc, [
  "/Qp",
  "/DStageDir=" + stageDir,
  "/DAppVersion=" + version,
  join(root, "installer", "lanquiz.iss")
]);

const setup = join(releaseDir, `LanquizSetup-${version}.exe`);
if (!existsSync(setup)) {
  throw new Error(`Expected installer was not written: ${setup}`);
}
console.log("");
console.log(
  `Installer: ${setup} (${(statSync(setup).size / 1024 / 1024).toFixed(1)} MB)`
);
console.log(
  "Give teachers this file: double-click, click Next/Install, Lanquiz opens from the desktop icon."
);

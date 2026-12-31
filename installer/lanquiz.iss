; Inno Setup script for the Lanquiz Windows installer.
; Built by scripts/installer.mjs:  ISCC /DStageDir=... /DAppVersion=... lanquiz.iss
#ifndef AppVersion
  #define AppVersion "2.0.0"
#endif
#define AppName "Lanquiz"
#define AppPublisher "Eziz (modifications), Denys Nykula (original Lanquiz)"
#define AppURL "https://github.com/ezizsir/lanquiz"
#define AppExe "Lanquiz.exe"

[Setup]
AppId={{7E3C2F1A-9B54-4E8D-A6C1-2F4B8D9E1A77}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
AppPublisherURL={#AppURL}
AppSupportURL={#AppURL}/issues
AppUpdatesURL={#AppURL}/releases
DefaultDirName={autopf}\{#AppName}
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
#ifndef InstallMode
  #define InstallMode "admin"
#endif
PrivilegesRequired={#InstallMode}
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\release
OutputBaseFilename=LanquizSetup-{#AppVersion}
SetupIconFile=lanquiz.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName}
LicenseFile=..\COPYING
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#StageDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\{#AppExe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\{#AppExe}"; Tasks: desktopicon

[Run]
Filename: "netsh.exe"; Parameters: "advfirewall firewall add rule name=""Lanquiz"" dir=in action=allow program=""{app}\node.exe"" enable=yes profile=private"; Flags: runhidden; StatusMsg: "Allowing Lanquiz on the local network..."
Filename: "{app}\{#AppExe}"; Description: "Start {#AppName} now"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "taskkill.exe"; Parameters: "/IM {#AppExe} /T /F"; Flags: runhidden; RunOnceId: "StopLanquiz"
Filename: "netsh.exe"; Parameters: "advfirewall firewall delete rule name=""Lanquiz"""; Flags: runhidden; RunOnceId: "RemoveFirewallRule"

[UninstallDelete]
Type: files; Name: "{app}\storage\*"
Type: dirifempty; Name: "{app}\storage"
Type: filesandordirs; Name: "{app}\data"

[Code]
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  QuizzesPath: String;
  NewLine: String;
begin
  if CurUninstallStep = usPostUninstall then
  begin
    QuizzesPath := ExpandConstant('{localappdata}\lanquiz-nodejs\Data');
    NewLine := #13#10;
    if DirExists(QuizzesPath) then
      MsgBox('Your quizzes and photos were kept in:' + NewLine + QuizzesPath + NewLine + NewLine + 'Delete that folder if you want to remove them.',
        mbInformation, MB_OK);
  end;
end;
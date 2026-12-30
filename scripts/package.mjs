// Builds the portable teacher package:
//   release/lanquiz-teacher/      ready-to-copy folder
//   release/lanquiz-teacher.zip   what you hand to a teacher
// Usage: npm run package [-- --no-build]
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const args = new Set(process.argv.slice(2));
const skipBuild = args.has("--no-build");
const releaseDir = join(root, "release");
const staging = join(releaseDir, "lanquiz-teacher");
const zipPath = join(releaseDir, "lanquiz-teacher.zip");
const windows = process.platform == "win32";

function build() {
  if (skipBuild && existsSync(join(root, "dist", "index.html"))) {
    console.log("Skipping build (--no-build, dist/index.html exists).");
    return;
  }
  run("npm", ["run", "build"], { shell: windows });
}

/**
 * @param {string} source
 * @param {string} destination
 */
function copy(source, destination) {
  cpSync(join(root, source), join(staging, destination), { recursive: true });
}

function copyNodeRuntime() {
  const binaryName = windows ? "node.exe" : "node";
  cpSync(process.execPath, join(staging, binaryName));
  if (!windows) {
    chmodSync(join(staging, binaryName), 0o755);
  }
  console.log(
    `Bundled Node runtime: ${process.execPath} -> ${binaryName} (${process.version})`
  );
  const nodeDir = dirname(process.execPath);
  const license = ["LICENSE", "LICENSE.txt", "LICENSE.md"]
    .map((name) => join(nodeDir, name))
    .find((path) => existsSync(path));
  if (license) {
    cpSync(license, join(staging, "NODE-LICENSE.txt"));
  } else {
    console.log(
      `Note: no Node license file found next to ${process.execPath}; NODE-LICENSE.txt was not bundled.`
    );
  }
}

/**
 * @param {string} path
 * @returns {number}
 */
function folderSize(path) {
  const stats = statSync(path);
  if (!stats.isDirectory()) {
    return stats.size;
  }
  return readdirSync(path).reduce(
    (sum, name) => sum + folderSize(join(path, name)),
    0
  );
}

function installProductionDependencies() {
  const lock = join(root, "package-lock.json");
  if (existsSync(lock)) {
    cpSync(lock, join(staging, "package-lock.json"));
    run(
      "npm",
      [
        "ci",
        "--omit=dev",
        "--ignore-scripts",
        "--prefer-offline",
        "--no-audit",
        "--no-fund"
      ],
      { cwd: staging, shell: windows }
    );
    rmSync(join(staging, "package-lock.json"), { force: true });
  } else {
    run(
      "npm",
      [
        "install",
        "--omit=dev",
        "--ignore-scripts",
        "--prefer-offline",
        "--no-package-lock",
        "--no-audit",
        "--no-fund"
      ],
      { cwd: staging, shell: windows }
    );
  }
}

/**
 * @param {number} bytes
 * @returns {string}
 */
function megabytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * @param {string} command
 * @param {string[]} commandArgs
 * @param {import("node:child_process").SpawnSyncOptions} [options]
 */
function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd: root,
    stdio: "inherit",
    ...options
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status != 0) {
    throw new Error(
      `${command} ${commandArgs.join(" ")} exited with code ${result.status}`
    );
  }
}

function writeRuntimePackageJson() {
  const source = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));
  const runtime = {
    author: source.author,
    dependencies: source.dependencies,
    description: source.description,
    license: source.license,
    name: source.name,
    private: true,
    type: source.type,
    version: source.version
  };
  writeFileSync(
    join(staging, "package.json"),
    `${JSON.stringify(runtime, undefined, 2)}\n`
  );
}

function zip() {
  rmSync(zipPath, { force: true });
  if (windows) {
    const systemTar = join(
      process.env["SystemRoot"] || "C:\\Windows",
      "System32",
      "tar.exe"
    );
    if (existsSync(systemTar)) {
      // bsdtar writes portable zip entries with forward slashes; PowerShell's
      // Compress-Archive stores backslashes, which break unzip on Linux.
      try {
        run(systemTar, [
          "-a",
          "-c",
          "-f",
          zipPath,
          "-C",
          releaseDir,
          "lanquiz-teacher"
        ]);
        return;
      } catch (error) {
        console.log(`tar.exe zip failed (${error}); trying Compress-Archive.`);
      }
    }
    /** @param {string} value @returns {string} */
    const quote = (value) => `'${value.replaceAll("'", "''")}'`;
    run(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        `Compress-Archive -LiteralPath ${quote(staging)} -DestinationPath ${quote(zipPath)} -Force`
      ],
      { cwd: releaseDir }
    );
    return;
  }
  const zipCheck = spawnSync("zip", ["-v"], { stdio: "ignore" });
  if (zipCheck.error || zipCheck.status != 0) {
    throw new Error(
      "The `zip` command is required to create the package archive on this system."
    );
  }
  run("zip", ["-r", "-q", zipPath, "lanquiz-teacher"], { cwd: releaseDir });
}

// Clear a previous package first so an interrupted run never leaves stale files
// (and so `tsc` in build() never sees an old release/ folder).
rmSync(staging, { force: true, recursive: true });
rmSync(zipPath, { force: true });

build();

mkdirSync(releaseDir, { recursive: true });

for (const item of ["index.js", "dist", "po", "src", "static", "COPYING"]) {
  copy(item, item);
}
// Tests need dev dependencies and are not part of the shipped app.
rmSync(join(staging, "src", "test"), { force: true, recursive: true });
copy("scripts/launcher.mjs", "launcher.mjs");
copy("scripts/launcher-lib.mjs", "launcher-lib.mjs");
copy("README-teacher.txt", "README-teacher.txt");
copy("Start Lanquiz.bat", "Start Lanquiz.bat");
copy("start-lanquiz.sh", "start-lanquiz.sh");
if (!windows) {
  chmodSync(join(staging, "start-lanquiz.sh"), 0o755);
}
mkdirSync(join(staging, "storage"), { recursive: true });
writeFileSync(join(staging, "storage", ".gitkeep"), "");
mkdirSync(join(staging, "data"), { recursive: true });
writeFileSync(join(staging, "data", ".gitkeep"), "");
writeRuntimePackageJson();
copyNodeRuntime();
installProductionDependencies();
zip();

console.log("");
console.log(`Package folder: ${staging} (${megabytes(folderSize(staging))})`);
console.log(
  `Zip archive:    ${zipPath} (${megabytes(statSync(zipPath).size)})`
);
if (windows) {
  console.log(
    "Give the zip to the teacher: unzip it, open the folder, double-click Start Lanquiz.bat."
  );
} else {
  console.log(
    "Give the zip to the teacher: unzip it, run ./start-lanquiz.sh inside the folder."
  );
}

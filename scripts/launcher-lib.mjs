import { join } from "node:path";

export const defaultPort = 8000;
export const portAttempts = 11;

/**
 * Environment variable that makes evikit's sqlite wrapper (env-paths) store
 * the database in the package's data folder instead of the user profile.
 *
 * @param {string} platform
 * @param {string} dataDir
 */
export function dataEnv(platform, dataDir) {
  return platform == "win32"
    ? { LOCALAPPDATA: dataDir }
    : { XDG_DATA_HOME: dataDir };
}

/**
 * Folders for an installed app: kept in the user profile (outside the
 * install folder) so quizzes and photos survive updates and uninstalling,
 * and so the app can write there without administrator rights.
 *
 * @param {Record<string, string | undefined>} env
 * @param {string} [platform]
 */
export function installedFolders(env, platform = process.platform) {
  const base =
    platform == "win32"
      ? env["LOCALAPPDATA"] || ""
      : env["XDG_DATA_HOME"] || join(env["HOME"] || "", ".local", "share");
  const data = join(
    base,
    "lanquiz-nodejs",
    platform == "win32" ? "Data" : "data"
  );
  return { data, storage: join(data, "storage") };
}

/**
 * Folders kept inside the package so it can live on a USB stick.
 *
 * @param {string} root
 */
export function packageFolders(root) {
  return { data: join(root, "data"), storage: join(root, "storage") };
}

/**
 * Ports to try in order: the preferred port and the next ones up to 65535.
 *
 * @param {Record<string, string | undefined>} env
 * @param {number} [attempts]
 */
export function portCandidates(env, attempts = portAttempts) {
  const start = preferredPort(env);
  const ports = [];
  for (let port = start; port < 65536 && ports.length < attempts; port++) {
    ports.push(port);
  }
  return ports;
}

/**
 * First port the launcher tries. LANQUIZ_PORT lets a teacher (or a test)
 * override the packaged default without touching a system-wide PORT variable.
 *
 * @param {Record<string, string | undefined>} env
 */
export function preferredPort(env) {
  return (
    validPort(env["LANQUIZ_PORT"]) ?? validPort(env["PORT"]) ?? defaultPort
  );
}

/**
 * Environment changes applied before index.js is imported. Only the primary
 * process should pick the port and set LANQUIZ_TEACHER_MODE.
 *
 * @param {{
 *   dataDir: string,
 *   env: Record<string, string | undefined>,
 *   installed?: boolean,
 *   platform: string,
 *   port: number,
 *   storageDir?: string,
 * }} props
 */
export function teacherEnv({
  dataDir,
  env,
  installed = false,
  platform,
  port,
  storageDir
}) {
  /** @type {Record<string, string>} */
  const changes = {
    ...(installed ? {} : dataEnv(platform, dataDir)),
    LANQUIZ_TEACHER_MODE: "1",
    PORT: String(port)
  };
  if (storageDir) {
    changes["LANQUIZ_STORAGE"] = storageDir;
  }
  if (env["LANQUIZ_ORIGIN"]) {
    changes["ORIGIN"] = env["LANQUIZ_ORIGIN"];
  }
  return changes;
}

/**
 * @param {string | undefined} value
 */
function validPort(value) {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : undefined;
}

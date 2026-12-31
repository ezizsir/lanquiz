import { spawn } from "node:child_process";
// Lanquiz launcher for the portable teacher package.
// Works on Windows, Linux and macOS with the bundled Node runtime and has no
// dependencies outside Node itself. evikit clusters the server, so this file
// runs again in every worker: only the primary process picks the port, opens
// the browser and enables the friendly banner, and workers inherit PORT.
import cluster from "node:cluster";
import { mkdirSync } from "node:fs";
import net from "node:net";
import { fileURLToPath } from "node:url";

import {
  installedFolders,
  packageFolders,
  portCandidates,
  preferredPort,
  teacherEnv
} from "./launcher-lib.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
process.chdir(root);
// The launcher sits next to index.js once packaged. Typed as a plain string so
// tsc does not try to resolve it from scripts/ during `npm run build`.
/** @type {string} */
const entry = "./index.js";

const installed = process.env["LANQUIZ_INSTALLED"] == "1";
const folders = installed
  ? installedFolders(process.env, process.platform)
  : packageFolders(root);
mkdirSync(folders.data, { recursive: true });
mkdirSync(folders.storage, { recursive: true });

const primary = cluster.isPrimary;

if (primary) {
  const port = await pickPort(process.env);
  if (port == undefined) {
    console.error(
      "Lanquiz could not find a free port. Close other copies of Lanquiz and try again."
    );
    process.exit(1);
  }
  applyEnv(port);
  await import(entry);
  void openWhenReady(port);
} else {
  applyEnv(Number(process.env["PORT"]) || preferredPort(process.env));
  await import(entry);
}

/** @param {number} port */
function applyEnv(port) {
  const changes = teacherEnv({
    dataDir: folders.data,
    env: process.env,
    installed,
    platform: process.platform,
    port,
    storageDir: folders.storage
  });
  for (const [key, value] of Object.entries(changes)) {
    process.env[key] = value;
  }
  if (!process.env["LANQUIZ_ORIGIN"]) {
    // syncOrigin() fills ORIGIN with the current LAN IPv4 address.
    delete process.env["ORIGIN"];
  }
}

/** @param {number} port */
function canConnect(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    socket.setTimeout(500);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

/** @param {number} port */
function canListen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once("error", () => resolve(false));
    server.listen({ exclusive: true, host: "127.0.0.1", port }, () => {
      server.close(() => resolve(true));
    });
  });
}

/** @param {string} url */
function openBrowser(url) {
  const [command, args] =
    process.platform == "win32"
      ? ["cmd", ["/c", "start", "", url]]
      : process.platform == "darwin"
        ? ["open", [url]]
        : ["xdg-open", [url]];
  const hint = () =>
    console.log(
      `Could not open a browser automatically. Open ${url} in your browser.`
    );
  try {
    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    child.once("error", hint);
    child.unref();
  } catch {
    hint();
  }
}

/**
 * Wait until a worker is accepting connections (cluster workers start after
 * the primary imported index.js), then open the default browser once.
 *
 * @param {number} port
 */
async function openWhenReady(port) {
  const url = `http://localhost:${port}`;
  const deadline = Date.now() + 20000;
  let ready = false;
  while (Date.now() < deadline) {
    if (await canConnect(port)) {
      ready = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  if (!ready) {
    console.log(
      `Could not confirm that Lanquiz started. Open ${url} in your browser if needed.`
    );
    return;
  }
  if (process.env["LANQUIZ_NO_BROWSER"]) {
    return;
  }
  openBrowser(url);
}

/**
 * @param {Record<string, string | undefined>} env
 * @returns {Promise<number | undefined>}
 */
async function pickPort(env) {
  for (const port of portCandidates(env)) {
    if (await canListen(port)) {
      return port;
    }
  }
  return undefined;
}

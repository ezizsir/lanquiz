import { mkdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Folder for uploaded images. Defaults to ./storage next to the app; the
 * packaged launchers set LANQUIZ_STORAGE to a folder their user can write to.
 */
export const storageDir = process.env["LANQUIZ_STORAGE"] || "storage";

export function ensureStorage() {
  mkdirSync(storageDir, { recursive: true });
}

/**
 * @param {string} name
 */
export function storageFile(name) {
  return join(storageDir, name);
}

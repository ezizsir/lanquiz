import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";

const privatePrefixes = ["192.168.", "10.", "172."];
const containerSignals = ["/.dockerenv", "/run/.containerenv"];

/**
 * Best guess at the URL that other devices on the same LAN can use to open
 * the app.
 */
export function lanOrigin() {
  const origin = process.env["ORIGIN"];
  if (origin) {
    return origin.replace(/\/+$/, "");
  }
  return detectedOrigin();
}

/**
 * ORIGIN is normally a LAN IPv4 saved in .env; DHCP can give the machine a new
 * address and leave it pointing at a host that no longer exists (wrong
 * "Server started at" message, QR code and SSR self-fetch target). Replace a
 * stale private IPv4 with the current LAN address before listen(). Public
 * domains, localhost and container setups (where ORIGIN is the host's address,
 * not a container interface) are left untouched.
 */
export function syncOrigin() {
  const origin = process.env["ORIGIN"];
  if (!origin) {
    process.env["ORIGIN"] = detectedOrigin();
    return;
  }
  if (containerSignals.some((path) => existsSync(path))) {
    return;
  }
  let hostname;
  try {
    hostname = new URL(origin).hostname;
  } catch {
    return;
  }
  if (!privatePrefixes.some((prefix) => hostname.startsWith(prefix))) {
    return;
  }
  if (localIPv4Addresses().includes(hostname)) {
    return;
  }
  process.env["ORIGIN"] = detectedOrigin();
}

function detectedOrigin() {
  const port = Number(process.env["PORT"]) || 5173;
  const address = preferredAddress(localIPv4Addresses()) || "localhost";
  return `http://${address}:${port}`;
}

/** @type {string[] | undefined} */
let cachedAddresses;
let cachedAddressesAt = 0;

/** @returns {string[]} */
function localIPv4Addresses() {
  const now = Date.now();
  if (cachedAddresses && now - cachedAddressesAt < 5000) {
    return cachedAddresses;
  }
  cachedAddresses = Object.values(networkInterfaces())
    .flatMap((infos) => infos || [])
    .filter(({ family, internal }) => !internal && family == "IPv4")
    .map(({ address }) => address);
  cachedAddressesAt = now;
  return cachedAddresses;
}

/** @param {string[]} addresses */
function preferredAddress(addresses) {
  return (
    privatePrefixes
      .flatMap((prefix) =>
        addresses.filter((candidate) => candidate.startsWith(prefix))
      )
      .at(0) || addresses.at(0)
  );
}

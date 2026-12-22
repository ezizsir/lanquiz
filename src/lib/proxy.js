import { hostname, networkInterfaces } from "node:os";

import { lanOrigin } from "./lan-url.js";

/**
 * With NODE_USE_ENV_PROXY=1, Node routes every fetch whose host is not in
 * NO_PROXY through HTTP(S)_PROXY. Evikit SSR fetches each page's API from
 * ORIGIN (the LAN address) with the global fetch, so local hosts must bypass
 * the proxy; external hosts (Kahoot, image URLs) keep using it. Undici's
 * EnvHttpProxyAgent re-reads NO_PROXY on every request, so editing
 * process.env at startup is enough.
 */
export function bypassProxyForLan() {
  const proxy =
    process.env["HTTP_PROXY"] ||
    process.env["http_proxy"] ||
    process.env["HTTPS_PROXY"] ||
    process.env["https_proxy"];
  if (!proxy) {
    return;
  }
  const entries = new Set(
    (process.env["no_proxy"] ?? process.env["NO_PROXY"] ?? "")
      .split(/[,\s]+/)
      .filter(Boolean)
  );
  for (const host of ["localhost", "127.0.0.1", "::1", hostname()]) {
    entries.add(host);
  }
  for (const infos of Object.values(networkInterfaces())) {
    for (const info of infos || []) {
      if (info.address) {
        entries.add(info.address);
      }
    }
  }
  try {
    entries.add(new URL(lanOrigin()).hostname.replace(/^\[|\]$/g, ""));
  } catch {
    // lanOrigin() is always a URL; ignore unlikely parse failures.
  }
  const value = [...entries].join(",");
  process.env["NO_PROXY"] = value;
  process.env["no_proxy"] = value;
}

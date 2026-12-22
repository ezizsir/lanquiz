import { equal, ok } from "node:assert/strict";
import { networkInterfaces } from "node:os";
import test, { after } from "node:test";

import { bypassProxyForLan } from "../../lib/proxy.js";

const keys = ["HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "no_proxy", "ORIGIN"];

/** @param {Record<string, string | undefined>} previous */
function restore(previous) {
  for (const [key, value] of Object.entries(previous)) {
    if (value == undefined) {
      Reflect.deleteProperty(process.env, key);
    } else {
      process.env[key] = value;
    }
  }
}

function snapshot() {
  return Object.fromEntries(keys.map((key) => [key, process.env[key]]));
}

test("With a proxy env, LAN hosts bypass the proxy while external hosts keep using it", () => {
  const previous = snapshot();
  after(() => restore(previous));

  delete process.env["HTTP_PROXY"];
  delete process.env["HTTPS_PROXY"];
  delete process.env["no_proxy"];
  process.env["NO_PROXY"] = "localhost,127.0.0.1";
  process.env["ORIGIN"] = "http://192.168.100.182:5199";

  // No proxy configured: nothing changes.
  bypassProxyForLan();
  equal(process.env["NO_PROXY"], "localhost,127.0.0.1");

  process.env["HTTP_PROXY"] = "http://127.0.0.1:10808";
  process.env["HTTPS_PROXY"] = "http://127.0.0.1:10808";
  bypassProxyForLan();

  const entries = (process.env["NO_PROXY"] || "").split(",");
  ok(entries.includes("localhost"));
  ok(entries.includes("127.0.0.1"));
  ok(entries.includes("192.168.100.182"));
  for (const info of Object.values(networkInterfaces()).flatMap(
    (infos) => infos || []
  )) {
    ok(entries.includes(info.address), `missing interface ${info.address}`);
  }
  // External hosts must keep going through the proxy.
  ok(!entries.includes("create.kahoot.it"));
  ok(!entries.includes("commons.wikimedia.org"));
  equal(process.env["no_proxy"], process.env["NO_PROXY"]);

  // Idempotent.
  const once = process.env["NO_PROXY"];
  bypassProxyForLan();
  equal(process.env["NO_PROXY"], once);
});

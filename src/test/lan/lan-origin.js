import { equal, notEqual, ok } from "node:assert/strict";
import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import test, { after } from "node:test";

import { lanOrigin, syncOrigin } from "../../lib/lan-url.js";

const keys = ["ORIGIN", "PORT"];
const inContainer =
  existsSync("/.dockerenv") || existsSync("/run/.containerenv");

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

test(
  "A stale LAN ORIGIN is replaced with the machine's current IPv4 address",
  {
    skip: inContainer && "ORIGIN in a container is the host's address"
  },
  () => {
    const previous = snapshot();
    after(() => restore(previous));
    process.env["PORT"] = "8000";
    process.env["ORIGIN"] = "http://192.168.255.254:8000";

    syncOrigin();

    notEqual(process.env["ORIGIN"], "http://192.168.255.254:8000");
    equal(process.env["ORIGIN"], lanOrigin());
    ok(process.env["ORIGIN"]?.endsWith(":8000"));
    const addresses = Object.values(networkInterfaces()).flatMap(
      (infos) => infos || []
    );
    ok(
      addresses.some(
        ({ address }) => process.env["ORIGIN"] == `http://${address}:8000`
      ),
      "expected a local interface address"
    );
  }
);

test("Explicit domains and localhost are kept; a missing ORIGIN is detected", () => {
  const previous = snapshot();
  after(() => restore(previous));
  process.env["PORT"] = "8000";

  process.env["ORIGIN"] = "https://example.org";
  syncOrigin();
  equal(process.env["ORIGIN"], "https://example.org");

  process.env["ORIGIN"] = "http://localhost:8000";
  syncOrigin();
  equal(process.env["ORIGIN"], "http://localhost:8000");

  delete process.env["ORIGIN"];
  syncOrigin();
  equal(process.env["ORIGIN"], lanOrigin());
  ok(process.env["ORIGIN"]?.startsWith("http://"));
});

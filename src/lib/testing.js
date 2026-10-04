import { cleanup } from "@testing-library/preact";
import { JSDOM } from "jsdom";
import { ok } from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { after, mock } from "node:test";

/** @param {{ baseElement: { outerHTML: string } }} props */
export async function logClasses({ baseElement }) {
  await writeFile(
    "./classes.log",
    [
      ...new Set([
        ...(existsSync("./classes.log")
          ? (await readFile("./classes.log", "utf-8")).split(/\n/g)
          : []),
        ...[
          ...new Set(
            baseElement.outerHTML
              .matchAll(/class=(?:"([^"]+)"|'([^']+)'|([^ ]+))/g)
              .flatMap(([, double, single, none]) =>
                (double || single || none || "").split(" ")
              )
          )
        ].map((className) => className.split(/[:!]|^!?-/).at(-1) || "")
      ])
    ]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
      .join("\n")
  );
}

/**
 * @param {string} url
 * @param {{ fetch: boolean }} [props]
 */
export async function jsdom(url, { fetch } = { fetch: false }) {
  const { window } = fetch ? await JSDOM.fromURL(url) : new JSDOM("", { url });
  const alert = mock.fn();
  const setHref = mock.fn();
  const location = new Proxy(window.location, {
    set: (target, property, value) => {
      if (property == "href") {
        setHref(value);
      } else {
        Object.assign(target, { [property]: value });
      }
      return true;
    }
  });
  Object.assign(window, { alert, location });
  Object.assign(globalThis, {
    addEventListener: window.addEventListener,
    alert,
    document: window.document,
    location,
    removeEventListener: window.removeEventListener,
    scrollTo: window.scrollTo,
    window
  });
  after(async () => {
    await cleanup();
  });
  return { alert, setHref };
}

/** @param {{ api(): { onRequest(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse<import("node:http").IncomingMessage>): void } }} props */
export async function temporary({ api }) {
  const server = createServer(api().onRequest);
  await new Promise((resolve) => {
    server.listen(resolve);
  });
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });
  const address = server.address();
  ok(address && typeof address != "string");
  return { origin: `http://localhost:${address.port}` };
}

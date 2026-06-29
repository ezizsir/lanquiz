import express from "express";
import { deepEqual, ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";
import { object, string } from "valibot";

import { h1 } from "../../lib/evikit/html.js";
import { hydrate, Router, ssr } from "../../lib/evikit/index.js";
import {
  endpoint,
  json,
  production,
  route,
  router
} from "../../lib/evikit/server.js";
import { useApi } from "../../lib/evikit/use-api.js";
import { jsdom } from "../../lib/test.js";

test("For each `/path`, fetch `/api/path` and SSR the page", async () => {
  const EchoValueGet = {
    input: object({ value: string() }),
    outputs: { 200: object({ echo: string() }) }
  };

  function api() {
    return router(
      { pkg: { name: randomBytes(8).toString("hex"), version: "1.0.0" } },
      route("/api/echo/:value", {
        get: endpoint(EchoValueGet, async ({ input }) =>
          json({ echo: input.value })
        )
      })
    );
  }

  function EchoValuePage() {
    const { data } = useApi(EchoValueGet);

    return h1(null, data?.echo);
  }

  const noMatchingApiText = ":)";
  function NoMatchingApiPage() {
    return h1(null, noMatchingApiText);
  }

  /** @param {{ dehydratedState?: ReturnType<import("../../lib/evikit/query.js").dehydrate> | undefined, i18n: ReturnType<import("../../lib/evikit/i18n.js").useI18n> }} props */
  function App({ dehydratedState, i18n }) {
    return h(
      Router,
      { dehydratedState, i18n },
      h(Route, { component: EchoValuePage, path: "/echo/:value" }),
      h(Route, { component: NoMatchingApiPage, path: "/no-matching-api" })
    );
  }

  /** @param {{ lang?: string, url: string }} data */
  async function prerender(data) {
    process.env["ORIGIN"] = origin;
    return await ssr(App, data);
  }

  const app = express();
  app.use(api().onRequest);
  app.use(
    production({
      html: `<!doctype html>
        <meta charset="utf-8" />
        <title>-</title>
        <div id="app">-<!--app-html-->`,
      prerender
    })
  );
  const server = app.listen();
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const address = server.address();
  ok(address && typeof address != "string");
  const origin = `http://localhost:${address.port}`;

  const value = randomBytes(8).toString("hex");
  await jsdom(`${origin}/echo/${encodeURIComponent(value)}`, { fetch: true });
  await hydrate(App, "#app");
  deepEqual(document.querySelector("h1")?.textContent, value);

  await jsdom(`${origin}/no-matching-api`, { fetch: true });
  await hydrate(App, "#app");
  deepEqual(document.querySelector("h1")?.textContent, noMatchingApiText);
});

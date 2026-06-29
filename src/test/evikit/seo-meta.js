import express from "express";
import { useMeta, useTitle } from "hoofd/preact";
import { deepEqual, ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";
import { object, string } from "valibot";

import { h1, main, p } from "../../lib/evikit/html.js";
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

test("Have SEO meta descriptions", async () => {
  const HomeGet = {
    input: object({ lang: string() }),
    outputs: { 200: object({ description: string(), title: string() }) }
  };

  const title = randomBytes(8).toString("hex");
  const description = randomBytes(8).toString("hex");
  function api() {
    return router(
      { pkg: { name: randomBytes(8).toString("hex"), version: "1.0.0" } },
      route("/api", {
        get: endpoint(HomeGet, async () => json({ description, title }))
      })
    );
  }

  function HomePage() {
    const { data } = useApi(HomeGet);
    useTitle(String(data?.title));
    useMeta({ content: String(data?.description), name: "description" });

    return main(null, h1(null, data?.title), p(null, data?.description));
  }

  /** @param {{ dehydratedState?: ReturnType<import("../../lib/evikit/query.js").dehydrate> | undefined, i18n: ReturnType<import("../../lib/evikit/i18n.js").useI18n> }} props */
  function App({ dehydratedState, i18n }) {
    return h(
      Router,
      { dehydratedState, i18n },
      h(Route, { component: HomePage, path: "/" })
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
        <!--app-head-->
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

  await jsdom(`${origin}/`, { fetch: true });
  await hydrate(App, "#app");
  deepEqual(document.querySelector("title")?.textContent, title);
  deepEqual(
    document.querySelector('[name="description"]')?.getAttribute("content"),
    description
  );
});

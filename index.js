// @ts-check
// Not included in tsconfig.json because depends on dist.

import express from "express";
import fs from "node:fs/promises";
import { Fragment, h } from "preact";
import { renderToString } from "preact-render-to-string";

import { prerender } from "./dist/index.js";
import { apiRouter } from "./src/routes/api/router.js";

const port = process.env.PORT || 5173;
const templateHtml = await fs.readFile("./dist/index.html", "utf-8");

const app = express();
app.use(apiRouter());
app.use("/", express.static("./dist", { index: false, redirect: false }));

app.use("*all", async (req, res, next) => {
  if (/^\/api($|\/)/.test(req.originalUrl)) {
    next();
    return;
  }
  try {
    const host = process.env.ORIGIN || `http://localhost:${port}`;
    let data;
    const apiRouteWithSamePath = await fetch(
      host +
        req.originalUrl.replace(/^\//, "/api/").replace(/^\/api\/$/, "/api")
    );
    if (apiRouteWithSamePath.status == 200) {
      data = await apiRouteWithSamePath.json();
    }
    const rendered = await prerender({
      langs: req.acceptsLanguages(),
      url: req.originalUrl,
      ...data
    });
    let template = templateHtml;
    if (rendered.head.lang) {
      template = template.replace('"uk"', rendered.head.lang);
    }
    const head = rendered.head;
    res
      .status(200)
      .set({ "Content-Type": "text/html" })
      .send(
        template
          .replace(/<title>.+<\/title>/, () =>
            renderToString(h("title", {}, head.title))
          )
          .replace(
            `<!--app-head-->`,
            renderToString(
              h(
                Fragment,
                {},
                [...head.elements.values()].map(({ props, type }) =>
                  h(type, props)
                )
              )
            )
          )
          .replace(
            /(<div id="app">).+<!--app-html-->/,
            (_, div) =>
              div +
              rendered.html +
              '<script type="application/json" id="preact-prerender-data">' +
              JSON.stringify(rendered.data).replace(/\//g, "\\/") +
              "</script>"
          )
      );
  } catch (error) {
    const e = /** @type {any} */ (error);
    console.log(e.stack);
    res.status(500).end(e.stack);
  }
});

app.listen(port, () => {
  console.log(`Server started at http://localhost:${port}`);
});

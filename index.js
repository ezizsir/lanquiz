// @ts-check
// Not included in tsconfig.json because depends on dist.

import compression from "compression";
import express from "express";
import fs from "node:fs/promises";
import { Fragment, h } from "preact";
import { renderToString } from "preact-render-to-string";

import { prerender } from "./dist/index.js";
import { apiRouter } from "./src/routes/api/router.js";

const port = process.env.PORT || 5173;
const templateHtml = await fs.readFile("./dist/index.html", "utf-8");

const app = express();
app.use(compression());
app.use(apiRouter());
app.use("/", express.static("./dist", { index: false, redirect: false }));
app.use("/static", express.static("./static"));
app.use("/storage", express.static("./storage"));

app.get("*all", async (req, res) => {
  try {
    const rendered = await prerender({
      langs: req.acceptsLanguages(),
      url: req.originalUrl
    });
    res
      .status(
        // https://indieweb.org/meta_http-equiv_status
        Number(
          [...rendered.head.elements.values()]
            .find(
              ({ props, type }) =>
                type == "meta" && props["http-equiv"] == "status"
            )
            ?.props.content.replace(/ .*/, "")
        ) || 200
      )
      .set({ "Content-Type": "text/html" })
      .send(
        templateHtml
          .replace(/lang=".+?"/, () => `lang="${rendered.head.lang}"`)
          .replace(/<title>.+<\/title>/, () =>
            renderToString(h("title", {}, rendered.head.title))
          )
          .replace(/<meta http-equiv="status" content=".+?">/, "")
          .replace(
            `<!--app-head-->`,
            renderToString(
              h(
                Fragment,
                {},
                [...rendered.head.elements.values()].map(({ props, type }) =>
                  h(type, props)
                )
              )
            )
          )
          .replace(
            /(<div id="app">)[\s\S]+<!--app-html-->/,
            (_, div) =>
              div +
              rendered.html +
              '<script type="application/json" id="preact-prerender-data">' +
              JSON.stringify(rendered.data).replace(/\//g, "\\/") +
              "</script>"
          )
      );
  } catch (error) {
    console.error(error);
    res.sendStatus(500);
  }
});

const server = app.listen(port, (error) => {
  if (error) {
    console.error(error);
    process.exitCode = 1;
  } else {
    console.log(
      "Server started at " + (process.env.ORIGIN || `http://localhost:${port}`)
    );
  }
});
process.on("SIGTERM", () => {
  server.close();
});

// @ts-check
// Not included in tsconfig.json because depends on dist.

import compression from "compression";
import express from "express";
import { readFile } from "node:fs/promises";

import { prerender } from "./dist/index.js";
import { Endpoint } from "./src/lib/evikit/endpoint.js";
import { apiRouter } from "./src/routes/api/router.js";

const app = express();
app.use(compression());
app.use(apiRouter());
app.use("/", express.static("./dist", { index: false, redirect: false }));
app.use("/static", express.static("./static"));
app.use("/storage", express.static("./storage"));

const port = Number(process.env.PORT) || 5173;
Endpoint.production({
  app,
  html: await readFile("./dist/index.html", "utf-8"),
  origin: process.env.ORIGIN || `http://localhost:${port}`,
  port,
  prerender
});

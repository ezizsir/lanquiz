import compression from "compression";
import express from "express";
import { readFile } from "node:fs/promises";

import { api } from "./src/api.js";
import { prerender } from "./src/index.js";
import { production } from "./src/lib/evikit/server.js";

const app = express();
app.use(compression());
app.use(api());
app.use("/", express.static("./dist", { index: false, redirect: false }));
app.use("/static", express.static("./static"));
app.use("/storage", express.static("./storage"));
production({ app, prerender }, await readFile("./dist/index.html", "utf-8"));

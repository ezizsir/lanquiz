import "urlpattern-polyfill";
import compression from "compression";
import { listen, production } from "evikit/server";
import express from "express";
import { readFile } from "node:fs/promises";
import swaggerUi from "swagger-ui-express";

import { api } from "./src/api.js";
import { syncOrigin } from "./src/lib/lan-url.js";
import { bypassProxyForLan } from "./src/lib/proxy.js";
import { prerender } from "./src/prerender.js";

syncOrigin();
bypassProxyForLan();

const app = express();
app.use(compression());
app.use(api().onRequest);
app.use("/openapi", swaggerUi.serve, swaggerUi.setup(api().openapi));
app.use("/", express.static("./dist", { index: false, redirect: false }));
app.use("/static", express.static("./static"));
app.use("/storage", express.static("./storage"));
app.use(
  production({
    html: await readFile("./dist/index.html", "utf-8"),
    prerender
  })
);
listen(app);

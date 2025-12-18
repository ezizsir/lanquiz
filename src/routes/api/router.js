import express from "express";
import { attachRouting, createConfig, Documentation } from "express-zod-api";

import pkg from "../../../package.json" with { type: "json" };
import { getIntl } from "../../lib/intl.js";
import { apiServer } from "./+server.js";
import { apiAllHostsServer } from "./all-hosts/+server.js";
import { apiDetailsSlugIdServer } from "./details/[slug]/[id]/+server.js";
import { apiDetailsSlugIdHostServer } from "./details/[slug]/[id]/host/+server.js";
import { apiHostPinServer } from "./host/[pin]/+server.js";
import { apiHostPinAskServer } from "./host/[pin]/ask/+server.js";
import { apiImportServer } from "./import/+server.js";
import { apiPlayServer } from "./play/+server.js";
import { apiPlayIdServer } from "./play/[id]/+server.js";
import { apiPlayIdPickServer } from "./play/[id]/pick/+server.js";
import { apiPlayIdUserServer } from "./play/[id]/user/+server.js";

export function apiRouter() {
  const app = express();
  app.use(express.urlencoded());
  app.use(async (req, _, next) => {
    if (/^\/api($|\/)/.test(req.url)) {
      try {
        const intl = await getIntl(req.acceptsLanguages());
        req.url = `/${encodeURIComponent(intl.locale)}${req.url == "/" ? "" : req.url}`;
      } catch (error) {
        if (error) {
          return void next(error);
        }
      }
    }
    next();
  });

  const config = createConfig({ app, cors: false });
  const routing = /** @type {import("express-zod-api").Routing} */ ({
    "/:lang/api": apiServer,
    "/:lang/api/all-hosts": apiAllHostsServer,
    "/:lang/api/details/:slug/:id": apiDetailsSlugIdServer,
    "/:lang/api/details/:slug/:id/host": apiDetailsSlugIdHostServer,
    "/:lang/api/host/:pin": apiHostPinServer,
    "/:lang/api/host/:pin/ask": apiHostPinAskServer,
    "/:lang/api/import": apiImportServer,
    "/:lang/api/play": apiPlayServer,
    "/:lang/api/play/:id": apiPlayIdServer,
    "/:lang/api/play/:id/pick": apiPlayIdPickServer,
    "/:lang/api/play/:id/user": apiPlayIdUserServer
  });
  attachRouting(config, routing);

  const documentation = JSON.parse(
    new Documentation({
      config,
      routing,
      serverUrl: process.env.ORIGIN || "",
      title: pkg.name,
      version: pkg.version
    }).getSpecAsJson()
  );
  app.get("/openapi.json", (_, res) => res.json(documentation));

  return app;
}

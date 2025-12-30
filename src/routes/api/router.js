import cookieParser from "cookie-parser";
import express from "express";
import swaggerUi from "swagger-ui-express";

import pkg from "../../../package.json" with { type: "json" };
import { getIntl } from "../../lib/intl.js";
import { Endpoint } from "../../lib/server/endpoint.js";
import { apiHomeServer } from "./+server.js";
import { apiAllHostsServer } from "./all-hosts/+server.js";
import { apiCreateServer } from "./create/+server.js";
import { apiDetailsSlugIdServer } from "./details/[slug]/[id]/+server.js";
import { apiDetailsSlugIdDeleteServer } from "./details/[slug]/[id]/delete/+server.js";
import { apiDetailsSlugIdHostServer } from "./details/[slug]/[id]/host/+server.js";
import { apiHostPinServer } from "./host/[pin]/+server.js";
import { apiHostPinAskServer } from "./host/[pin]/ask/+server.js";
import { apiImportServer } from "./import/+server.js";
import { apiPlayServer } from "./play/+server.js";
import { apiPlayIdServer } from "./play/[id]/+server.js";
import { apiPlayIdPickServer } from "./play/[id]/pick/+server.js";
import { apiPlayIdUserServer } from "./play/[id]/user/+server.js";
import { apiQuestionServer } from "./question/+server.js";
import { apiQuestionIdServer } from "./question/[id]/+server.js";
import { apiQuestionIdAfterServer } from "./question/[id]/after/+server.js";
import { apiQuestionIdDeleteServer } from "./question/[id]/delete/+server.js";

export function apiRouter() {
  const app = express();
  app.use(cookieParser());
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

  const { routing } = Endpoint.routing(app, {
    "/:lang/api": apiHomeServer,
    "/:lang/api/all-hosts": apiAllHostsServer,
    "/:lang/api/create": apiCreateServer,
    "/:lang/api/details/:slug/:id": apiDetailsSlugIdServer,
    "/:lang/api/details/:slug/:id/delete": apiDetailsSlugIdDeleteServer,
    "/:lang/api/details/:slug/:id/host": apiDetailsSlugIdHostServer,
    "/:lang/api/host/:pin": apiHostPinServer,
    "/:lang/api/host/:pin/ask": apiHostPinAskServer,
    "/:lang/api/import": apiImportServer,
    "/:lang/api/play": apiPlayServer,
    "/:lang/api/play/:id": apiPlayIdServer,
    "/:lang/api/play/:id/pick": apiPlayIdPickServer,
    "/:lang/api/play/:id/user": apiPlayIdUserServer,
    "/:lang/api/question": apiQuestionServer,
    "/:lang/api/question/:id": apiQuestionIdServer,
    "/:lang/api/question/:id/after": apiQuestionIdAfterServer,
    "/:lang/api/question/:id/delete": apiQuestionIdDeleteServer
  });
  app.all("/:lang/api/*all", (_, res) => res.sendStatus(404));

  const documentation = Endpoint.documentation({
    routing,
    serverUrl: process.env.ORIGIN || "",
    title: pkg.name,
    version: pkg.version
  });
  app.get("/openapi.json", (_, res) => res.json(documentation));
  app.use("/openapi", swaggerUi.serve, swaggerUi.setup(documentation));

  return app;
}

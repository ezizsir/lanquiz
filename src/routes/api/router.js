import express from "express";
import swaggerUi from "swagger-ui-express";

import pkg from "../../../package.json" with { type: "json" };
import { acceptLanguages } from "../../lib/accept.js";
import { Endpoint } from "../../lib/evikit/endpoint.js";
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

acceptLanguages();

export function apiRouter() {
  const app = express();

  const { routing } = Endpoint.routing(app, {
    "/api": apiHomeServer,
    "/api/all-hosts": apiAllHostsServer,
    "/api/create": apiCreateServer,
    "/api/details/:slug/:id": apiDetailsSlugIdServer,
    "/api/details/:slug/:id/delete": apiDetailsSlugIdDeleteServer,
    "/api/details/:slug/:id/host": apiDetailsSlugIdHostServer,
    "/api/host/:pin": apiHostPinServer,
    "/api/host/:pin/ask": apiHostPinAskServer,
    "/api/import": apiImportServer,
    "/api/play": apiPlayServer,
    "/api/play/:id": apiPlayIdServer,
    "/api/play/:id/pick": apiPlayIdPickServer,
    "/api/play/:id/user": apiPlayIdUserServer,
    "/api/question": apiQuestionServer,
    "/api/question/:id": apiQuestionIdServer,
    "/api/question/:id/after": apiQuestionIdAfterServer,
    "/api/question/:id/delete": apiQuestionIdDeleteServer
  });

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

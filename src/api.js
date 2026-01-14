import express from "express";
import swaggerUi from "swagger-ui-express";

import pkg from "../package.json" with { type: "json" };
import { acceptLanguages } from "./lib/accept.js";
import { Server } from "./lib/evikit/server.js";
import { HomeServer } from "./routes/api/+server.js";
import { AllHostsServer } from "./routes/api/all-hosts/+server.js";
import { CreateServer } from "./routes/api/create/+server.js";
import { DetailsSlugIdServer } from "./routes/api/details/[slug]/[id]/+server.js";
import { DetailsSlugIdDeleteServer } from "./routes/api/details/[slug]/[id]/delete/+server.js";
import { DetailsSlugIdHostServer } from "./routes/api/details/[slug]/[id]/host/+server.js";
import { HostPinServer } from "./routes/api/host/[pin]/+server.js";
import { HostPinAskServer } from "./routes/api/host/[pin]/ask/+server.js";
import { ImportServer } from "./routes/api/import/+server.js";
import { PlayServer } from "./routes/api/play/+server.js";
import { PlayIdServer } from "./routes/api/play/[id]/+server.js";
import { PlayIdPickServer } from "./routes/api/play/[id]/pick/+server.js";
import { PlayIdUserServer } from "./routes/api/play/[id]/user/+server.js";
import { QuestionServer } from "./routes/api/question/+server.js";
import { QuestionIdServer } from "./routes/api/question/[id]/+server.js";
import { QuestionIdAfterServer } from "./routes/api/question/[id]/after/+server.js";
import { QuestionIdDeleteServer } from "./routes/api/question/[id]/delete/+server.js";

acceptLanguages();

export function api() {
  const app = express();

  const { router } = Server.router(app, {
    "/api": HomeServer,
    "/api/all-hosts": AllHostsServer,
    "/api/create": CreateServer,
    "/api/details/:slug/:id": DetailsSlugIdServer,
    "/api/details/:slug/:id/delete": DetailsSlugIdDeleteServer,
    "/api/details/:slug/:id/host": DetailsSlugIdHostServer,
    "/api/host/:pin": HostPinServer,
    "/api/host/:pin/ask": HostPinAskServer,
    "/api/import": ImportServer,
    "/api/play": PlayServer,
    "/api/play/:id": PlayIdServer,
    "/api/play/:id/pick": PlayIdPickServer,
    "/api/play/:id/user": PlayIdUserServer,
    "/api/question": QuestionServer,
    "/api/question/:id": QuestionIdServer,
    "/api/question/:id/after": QuestionIdAfterServer,
    "/api/question/:id/delete": QuestionIdDeleteServer
  });

  const documentation = Server.documentation({
    router,
    serverUrl: process.env.ORIGIN || "",
    title: pkg.name,
    version: pkg.version
  });
  app.get("/openapi.json", (_, res) => res.json(documentation));
  app.use("/openapi", swaggerUi.serve, swaggerUi.setup(documentation));

  return app;
}

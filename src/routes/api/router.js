import { toJsonSchema } from "@valibot/to-json-schema";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { object, parse, picklist } from "valibot";

import pkg from "../../../package.json" with { type: "json" };
import { getIntl } from "../../lib/intl.js";
import { apiHomeServer } from "./+server.js";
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

  /** @type {Record<string, Record<string, { input: { schema: import("valibot").ObjectSchema<any, undefined> }, outputs: { schema: import("valibot").ObjectSchema<any, undefined> | import("valibot").StringSchema<undefined>, status: number }[], handler: (request: import("express").Request, response: import("express").Response) => Promise<void> }>>} */
  const routing = {
    "/:lang/api": apiHomeServer,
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
  };
  for (const [path, methods] of Object.entries(routing)) {
    for (const [method, { handler }] of Object.entries(methods)) {
      app[parse(picklist(["get", "post"]), method)](path, handler);
    }
  }

  app.all("/:lang/api/*all", (_, res) => res.sendStatus(404));

  const documentation = {
    info: {
      title: pkg.name,
      version: pkg.version
    },
    openapi: "3.1.0",
    paths: Object.fromEntries(
      Object.entries(routing).map(([path, methods]) => [
        path,
        Object.fromEntries(
          Object.entries(methods).map(([method, { input, outputs }]) => {
            const parameters = path
              .split("/")
              .filter((component) => /^:/.test(component))
              .map((component) => component.slice(1));
            return [
              method,
              {
                parameters: parameters.map((name) => ({
                  in: "path",
                  name,
                  required: true,
                  schema: { type: "string" }
                })),
                ...(method == "post"
                  ? {
                      requestBody: [
                        {
                          content: {
                            "application/x-www-form-urlencoded": {
                              schema: toJsonSchema(
                                object(
                                  Object.fromEntries(
                                    Object.entries(input.schema.entries).filter(
                                      ([name]) => !parameters.includes(name)
                                    )
                                  )
                                )
                              )
                            }
                          }
                        }
                      ]
                    }
                  : undefined),
                responses: Object.fromEntries(
                  outputs.map(({ schema, status }) => [
                    status,
                    {
                      content: {
                        ["application/json"]: { schema: toJsonSchema(schema) }
                      }
                    }
                  ])
                )
              }
            ];
          })
        )
      ])
    ),
    servers: [{ url: process.env.ORIGIN || "" }]
  };
  app.get("/openapi.json", (_, res) => res.json(documentation));
  app.use("/openapi", swaggerUi.serve, swaggerUi.setup(documentation));

  return app;
}

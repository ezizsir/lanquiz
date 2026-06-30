import express from "express";
import { deepEqual, ok } from "node:assert/strict";
import test, { after } from "node:test";
import swaggerUi from "swagger-ui-express";

import { api } from "../../api.js";
import { temporary } from "../../lib/testing.js";

test("Generate API documentation with a Swagger overview", async () => {
  const { origin } = await temporary({ api });
  const openapi = await (await fetch(`${origin}/openapi.json`)).json();
  deepEqual(openapi.openapi, "3.1.0");
  deepEqual(openapi.info.title, "lanquiz");
  deepEqual(typeof openapi.info.version, "string");
  deepEqual(
    openapi.paths["/api"].get.responses[200].content["application/json"].schema
      .type,
    "object"
  );
  deepEqual(openapi.paths["/api/details/{slug}/{id}"].post.parameters, [
    { in: "path", name: "slug", required: true, schema: { type: "string" } },
    { in: "path", name: "id", required: true, schema: { type: "string" } }
  ]);
  deepEqual(
    openapi.paths["/api/play"].post.requestBody.content[
      "application/x-www-form-urlencoded"
    ].schema,
    {
      $schema: "http://json-schema.org/draft-07/schema#",
      properties: {
        hostPin: { type: "string" },
        lang: { type: "string" },
        playId: { type: "string" }
      },
      required: ["hostPin", "lang"],
      type: "object"
    }
  );
  deepEqual(
    openapi.paths["/api/play/{id}"].get.responses[200].content[
      "application/json"
    ].schema.properties.unasked.items.properties.priority.type,
    "integer"
  );

  const app = express();
  app.use(api().onRequest);
  app.use("/openapi", swaggerUi.serve, swaggerUi.setup(api().openapi));
  const server = app.listen();
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });
  const address = server.address();
  ok(address && typeof address != "string");
  ok(
    /lanquiz/.test(
      await (
        await fetch(
          `http://localhost:${address.port}/openapi/swagger-ui-init.js`
        )
      ).text()
    )
  );
});

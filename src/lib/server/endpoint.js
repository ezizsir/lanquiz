import { toJsonSchema } from "@valibot/to-json-schema";
import {
  object,
  optional,
  parse,
  picklist,
  record,
  string,
  union,
  ValiError
} from "valibot";

export class Endpoint {
  /** @type {import("./endpoint-generic.js").EndpointBuild} */
  static build({ input, outputs }) {
    return {
      handler(handler) {
        return {
          handler: async (request, response) => {
            let contentType, cookies, headers, output, status;
            try {
              ({ contentType, cookies, headers, output, status } = parse(
                union(
                  outputs.map(({ schema, status }) =>
                    object({
                      contentType: optional(string()),
                      cookies: optional(
                        record(string(), object({ value: string() }))
                      ),
                      headers: optional(record(string(), string())),
                      output: schema,
                      status: picklist([status])
                    })
                  )
                ),
                await handler({
                  input: parse(input.schema, {
                    ...request.cookies,
                    ...request.params,
                    ...request.body
                  })
                })
              ));
              response.status(status);
              if (headers) {
                for (const [name, value] of Object.entries(headers)) {
                  if (name.toLowerCase() != "content-type") {
                    response.setHeader(name, value);
                  }
                }
              }
              if (cookies) {
                for (const [name, { value }] of Object.entries(cookies)) {
                  response.cookie(name, value);
                }
              }
              if (contentType == "application/json") {
                response.json(output);
              } else {
                response.setHeader("content-type", contentType || "text/plain");
                response.send(output);
              }
            } catch (/** @type {any} */ error) {
              console.error(error);
              response
                .status(error instanceof ValiError ? 400 : 500)
                .setHeader("content-type", "text/plain")
                .send(error.message);
            }
          },
          input,
          outputs
        };
      }
    };
  }

  /** @param {{ routing: import("./endpoint-generic.js").EndpointRouting, serverUrl: string, title: string, version: string }} props */
  static documentation({ routing, serverUrl, title, version }) {
    return {
      info: { title, version },
      openapi: "3.1.0",
      paths: Object.fromEntries(
        Object.entries(routing).map(([path, methods]) => [
          path.replace(/:(\w+)/g, "{$1}"),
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
                        requestBody: {
                          content: {
                            "application/x-www-form-urlencoded": {
                              schema: toJsonSchema(
                                object(
                                  Object.fromEntries(
                                    Object.entries(input.schema.entries).filter(
                                      ([name]) => !parameters.includes(name)
                                    )
                                  )
                                ),
                                { ignoreActions: ["trim"] }
                              )
                            }
                          }
                        }
                      }
                    : undefined),
                  responses: Object.fromEntries(
                    outputs.map(({ schema, status }) => [
                      status,
                      {
                        content: {
                          ["application/json"]: { schema: toJsonSchema(schema) }
                        },
                        description:
                          status == 200
                            ? "OK"
                            : status == 302
                              ? "Found"
                              : "Bad Request"
                      }
                    ])
                  )
                }
              ];
            })
          )
        ])
      ),
      servers: [{ url: serverUrl }]
    };
  }

  /** @type {import("./endpoint-generic.js").EndpointJson} */
  static json(output) {
    return {
      contentType: /** @type {any} */ ("application/json"),
      output,
      status: 200
    };
  }

  /** @type {import("./endpoint-generic.js").EndpointRedirect} */
  static redirect(location, status, init) {
    return {
      contentType: /** @type {any} */ ("text/plain"),
      cookies: init?.cookies,
      headers: { location },
      output: location,
      status
    };
  }

  /**
   * @param {import("express").Express} app
   * @param {import("./endpoint-generic.js").EndpointRouting } routing
   */
  static routing(app, routing) {
    for (const [path, methods] of Object.entries(routing)) {
      for (const [method, { handler }] of Object.entries(methods)) {
        app[parse(picklist(["get", "post"]), method)](path, handler);
      }
    }
    return { routing };
  }

  /** @type {import("./endpoint-generic.js").EndpointText} */
  static text(output, status) {
    return {
      contentType: /** @type {any} */ ("text/plain"),
      output,
      status
    };
  }
}

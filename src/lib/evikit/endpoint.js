import { toJsonSchema } from "@valibot/to-json-schema";
import cookieParser from "cookie-parser";
import { urlencoded } from "express";
import { Fragment, h } from "preact";
import { renderToString } from "preact-render-to-string";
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

import { getIntl } from "./intl.js";

export const Endpoint = {
  /** @type {import("./endpoint-generic.js").EndpointBuild} */
  build({ input, outputs }) {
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
  },

  /** @param {{ routing: import("./endpoint-generic.js").EndpointRouting, serverUrl: string, title: string, version: string }} props */
  documentation({ routing, serverUrl, title, version }) {
    return {
      info: { title, version },
      openapi: "3.1.0",
      paths: Object.fromEntries(
        Object.entries(routing).map(([path, methods]) => [
          path.replace("/:lang", "").replace(/:(\w+)/g, "{$1}"),
          Object.fromEntries(
            Object.entries(methods).map(([method, { input, outputs }]) => {
              const parameters = path
                .replace("/:lang", "")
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
  },

  /** @type {import("./endpoint-generic.js").EndpointJson} */
  json(output) {
    return {
      contentType: /** @type {any} */ ("application/json"),
      output,
      status: 200
    };
  },

  /** @param {{ app: import("express").Express, html: string, origin: string, port: number, prerender({ langs, url }: { langs: string[], url: string }): Promise<{ data: {}, head: { elements: Set<{ props: { [k: string]: string }, type: string }>, lang: string, title: string }, html: string }> }} props */
  production({ app, html, origin, port, prerender }) {
    app.get("*all", async (req, res) => {
      try {
        const rendered = await prerender({
          langs: req.acceptsLanguages(),
          url: req.originalUrl
        });
        res.status(
          // https://indieweb.org/meta_http-equiv_status
          Number(
            [...rendered.head.elements.values()]
              .find(
                ({ props, type }) =>
                  type == "meta" && props["http-equiv"] == "status"
              )
              ?.props.content.replace(/ .*/, "")
          ) || 200
        );
        res.send(
          html
            .replace(/lang=".+?"/, () => `lang="${rendered.head.lang}"`)
            .replace(/<title>.+<\/title>/, () =>
              renderToString(h("title", null, rendered.head.title))
            )
            .replace(/<meta http-equiv="status" content=".+?">/, "")
            .replace(
              `<!--app-head-->`,
              renderToString(
                h(
                  Fragment,
                  null,
                  [...rendered.head.elements.values()].map(({ props, type }) =>
                    h(type, props)
                  )
                )
              )
            )
            .replace(
              /(<div id="app">)[\s\S]+<!--app-html-->/,
              (_, div) =>
                div +
                rendered.html +
                '<script type="application/json" id="preact-prerender-data">' +
                JSON.stringify(rendered.data).replace(/\//g, "\\/") +
                "</script>"
            )
        );
      } catch (error) {
        console.error(error);
        res.sendStatus(500);
      }
    });

    const server = app.listen(port, (error) => {
      if (error) {
        console.error(error);
        process.exitCode = 1;
      } else {
        console.log(`Server started at ${origin}`);
      }
    });
    process.on("SIGTERM", () => {
      server.close();
    });
  },

  /** @type {import("./endpoint-generic.js").EndpointRedirect} */
  redirect(location, status, init) {
    return {
      contentType: /** @type {any} */ ("text/plain"),
      cookies: init?.cookies,
      headers: { location },
      output: location,
      status
    };
  },

  /**
   * @param {import("express").Express} app
   * @param {import("./endpoint-generic.js").EndpointRouting } routing
   */
  routing(app, routing) {
    app.use(cookieParser());
    app.use(urlencoded());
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
    for (const [path, methods] of Object.entries(routing)) {
      for (const [method, { handler }] of Object.entries(methods)) {
        app[parse(picklist(["get", "post"]), method)]("/:lang" + path, handler);
      }
    }
    app.all("/:lang/api/*all", (_, res) => res.sendStatus(404));
    return { routing };
  },

  /** @type {import("./endpoint-generic.js").EndpointText} */
  text(output, status) {
    return {
      contentType: /** @type {any} */ ("text/plain"),
      output,
      status
    };
  }
};

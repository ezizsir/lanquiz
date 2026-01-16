import { toJsonSchema } from "@valibot/to-json-schema";
import acceptLanguage from "accept-language";
import cookieParser from "cookie-parser";
import { urlencoded } from "express";
import { po } from "gettext-parser";
import { readFile } from "node:fs/promises";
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

import { Po } from "./i18n.js";

/** @type {import("./server-generic.js").ServerEndpoint} */
export function endpoint({ input, outputs }, handler) {
  return {
    handler: async (request, response) => {
      let contentType, cookies, headers, output, status;
      try {
        ({ contentType, cookies, headers, output, status } = parse(
          union(
            Object.entries(outputs).map(([status, schema]) =>
              object({
                contentType: optional(string()),
                cookies: optional(
                  record(string(), object({ value: string() }))
                ),
                headers: optional(record(string(), string())),
                output: schema,
                status: picklist([Number(status)])
              })
            )
          ),
          await handler({
            input: parse(input, {
              ...request.cookies,
              ...request.params,
              ...request.body
            })
          })
        ));
        const location = headers
          ? Object.entries(headers).find(
              ([name]) => name.toLowerCase() == "location"
            )?.[1]
          : undefined;
        const opaqueRedirectWorkaround =
          request.header("accept") == "application/json" && location
            ? { location, status }
            : undefined;
        if (!opaqueRedirectWorkaround) {
          response.status(status);
        }
        if (headers) {
          for (const [name, value] of Object.entries(headers)) {
            const lower = name.toLowerCase();
            if (
              lower != "content-type" &&
              (lower != "location" || !opaqueRedirectWorkaround)
            ) {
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
        } else if (opaqueRedirectWorkaround) {
          response.json({ opaqueRedirectWorkaround });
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

/** @type {import("./server-generic.js").ServerJson} */
export function json(output) {
  return {
    contentType: /** @type {any} */ ("application/json"),
    output,
    status: 200
  };
}

/**
 * @param {{ app: import("express").Express, prerender({ langs, url }: { langs: string[], url: string }): Promise<{ data: {}, head: { elements: Set<{ props: { [k: string]: string }, type: string }>, lang: string, title: string }, html: string }> }} props
 * @param {string} html
 */
export function production({ app, prerender }, html) {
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
            ?.props["content"]?.replace(/ .*/, "")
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

  const port = Number(process.env["PORT"]) || 5173;
  const server = app.listen(port, (error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    } else {
      console.log(
        `Server started at ${process.env["ORIGIN"] || `http://localhost:${port}`}`
      );
    }
  });
  process.on("SIGTERM", () => {
    server.close();
  });
}

/** @type {import("./server-generic.js").ServerRedirect} */
export function redirect(location, status, init) {
  return {
    contentType: /** @type {any} */ ("text/plain"),
    cookies: init?.cookies,
    headers: { location },
    output: location,
    status
  };
}

/**
 * @param {{ app: import("express").Express, pkg: { name: string, version: string } }} app
 * @param {import("./server-generic.js").PathMethodServer } pathMethodServer
 */
export function router({ app, pkg }, pathMethodServer) {
  app.use(cookieParser());
  app.use(urlencoded());
  app.use(async (req, _, next) => {
    if (/^\/api($|\/)/.test(req.url)) {
      try {
        const lang =
          acceptLanguage.get(req.acceptsLanguages().join(", ")) || "en";
        req.url = `/${encodeURIComponent(lang)}${req.url}`;
      } catch (error) {
        if (error) {
          return void next(error);
        }
      }
    }
    next();
  });
  for (const [path, methods] of Object.entries(pathMethodServer)) {
    for (const [method, { handler }] of Object.entries(methods)) {
      app[parse(picklist(["get", "post"]), method)]("/:lang" + path, handler);
    }
  }
  app.all("/:lang/api/*all", (_, res) => res.sendStatus(404));

  Po.set(async (lang) =>
    po.parse(await readFile(`po/${encodeURIComponent(lang)}.po`, "utf-8"))
  );
  app.get("/po/:lang", async (req, res) => {
    const lang = acceptLanguage.get(req.params.lang) || "en";
    if (lang == "en") {
      res.sendStatus(404);
    } else {
      res.json(await Po.get(lang));
    }
  });

  const openapi = {
    info: { title: pkg.name, version: pkg.version },
    openapi: "3.1.0",
    paths: Object.fromEntries(
      Object.entries(pathMethodServer).map(([path, methods]) => [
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
                                  Object.entries(input.entries).filter(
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
                  Object.entries(outputs).map(([status, schema]) => [
                    status,
                    {
                      content: {
                        ["application/json"]: { schema: toJsonSchema(schema) }
                      },
                      description:
                        status == "200"
                          ? "OK"
                          : status == "302"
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
    servers: [{ url: process.env["ORIGIN"] || "" }]
  };
  app.get("/openapi.json", (_, res) => res.json(openapi));

  return { openapi };
}

/** @type {import("./server-generic.js").ServerText} */
export function text(output, status) {
  return {
    contentType: /** @type {any} */ ("text/plain"),
    output,
    status
  };
}

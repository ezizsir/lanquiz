import { HttpError } from "http-errors";
import identity from "lodash/identity.js";
import { optional, parse, record, string } from "valibot";

export class Endpoint {
  static form = identity;

  /** @type {import("./endpoint-template.js").EndpointBuildTemplate} */
  static build({ handler, input, output }) {
    return {
      handler: async (request, response) => {
        try {
          Endpoint.handler({
            output: parse(
              /** @type {any} */ (output),
              await handler({
                input: parse(/** @type {any} */ (input), {
                  ...request.params,
                  ...request.body
                })
              })
            ),
            response
          });
        } catch (error) {
          try {
            Endpoint.handler({
              error: error instanceof Error ? error : new Error("?"),
              response
            });
          } catch (error) {
            console.error(error);
            response
              .status(500)
              .send(error instanceof Error ? error : new Error("?"));
          }
        }
      },
      input,
      output
    };
  }

  /** @param {{ error?: Error, output?: any, response: import("express").Response }} props */
  static handler({ error, output, response }) {
    if (error) {
      console.error(error);
      let statusCode = 500;
      if (error instanceof HttpError) {
        statusCode = error.statusCode;
      }
      return void response
        .status(statusCode)
        .send(error.message || error.stack);
    }
    const cookies = parse(optional(record(string(), string())), output.cookies);
    for (const [name, value] of cookies ? Object.entries(cookies) : []) {
      response.cookie(name, value, {
        httpOnly: false,
        path: "/",
        secure: /^https/.test(process.env.ORIGIN || "")
      });
    }
    const location = parse(optional(string()), output.location);
    if (location) {
      return void response.redirect(location);
    }
    response.status(200).json(output);
  }
}

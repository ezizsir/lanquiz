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
            let contentType, headers, output, status;
            try {
              ({ contentType, headers, output, status } = parse(
                union(
                  outputs.map(({ schema, status }) =>
                    object({
                      contentType: optional(string()),
                      headers: optional(record(string(), string())),
                      output: schema,
                      status: picklist([status])
                    })
                  )
                ),
                await handler({
                  input: parse(input.schema, {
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

  /** @type {import("./endpoint-generic.js").EndpointJson} */
  static json(output) {
    return {
      contentType: /** @type {any} */ ("application/json"),
      output,
      status: 200
    };
  }

  /** @type {import("./endpoint-generic.js").EndpointRedirect} */
  static redirect(location, status) {
    return {
      contentType: /** @type {any} */ ("text/plain"),
      headers: { location },
      output: location,
      status
    };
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

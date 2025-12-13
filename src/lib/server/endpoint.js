import {
  EndpointsFactory,
  ensureHttpError,
  ResultHandler,
} from "express-zod-api";
import { any, record, string } from "zod";

export const Endpoint = new EndpointsFactory(
  new ResultHandler({
    handler: async ({ error, output, response }) => {
      if (error) {
        console.error(error);
        const { statusCode } = ensureHttpError(error);
        return void response
          .status(statusCode)
          .send(error.message || error.stack);
      }
      const cookies = record(string(), string())
        .optional()
        .parse(output.cookies);
      for (const [name, value] of cookies ? Object.entries(cookies) : []) {
        response.cookie(name, value, {
          httpOnly: false,
          path: "/",
          secure: /^https/.test(process.env.ORIGIN || ""),
        });
      }
      const location = string().optional().parse(output.location);
      if (location) {
        return void response.redirect(location);
      }
      response.status(200).json(output);
    },
    negative: any(),
    positive: (schema) => ({ schema }),
  }),
);

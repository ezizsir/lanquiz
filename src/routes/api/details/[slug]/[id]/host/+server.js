import { ez } from "express-zod-api";
import createHttpError from "http-errors";

import { apiDetailsSlugIdGetInput } from "../$types.js";
import { db, dbSelect } from "../../../../../../lib/server/db/index.js";
import { HostTable } from "../../../../../../lib/server/db/schema.js";
import { Endpoint } from "../../../../../../lib/server/endpoint.js";
import { apiDetailsSlugIdHostPostOutput } from "./$types.js";

export const apiDetailsSlugIdHostServer = {
  post: Endpoint.build({
    handler: async ({ input }) => {
      const { now, Quiz } = await dbSelect();
      if (!Quiz.some(({ id }) => id == input.id)) {
        throw createHttpError(404);
      }
      const [{ pin }] = await db
        .insert(HostTable)
        .values({ createdAt: now, quizId: input.id })
        .returning();
      return {
        cookies: { hostPin: pin.toString() },
        location: `/${encodeURIComponent(input.lang)}/host/${pin}`,
      };
    },
    input: ez.form(apiDetailsSlugIdGetInput.shape),
    output: apiDetailsSlugIdHostPostOutput,
  }),
};

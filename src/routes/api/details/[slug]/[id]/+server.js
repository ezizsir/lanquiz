import { eq } from "drizzle-orm";
import { string } from "valibot";

import { Endpoint } from "../../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { QuizTable } from "../../../../../lib/server/db/schema.js";
import {
  apiDetailsSlugIdGetInput,
  apiDetailsSlugIdGetOutput,
  apiDetailsSlugIdPostInput
} from "./$types.js";

export const apiDetailsSlugIdServer = {
  get: Endpoint.build({
    input: { schema: apiDetailsSlugIdGetInput },
    outputs: [
      { schema: apiDetailsSlugIdGetOutput, status: 200 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    return Endpoint.json({ params: input, quiz });
  }),

  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiDetailsSlugIdPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }

    await db
      .update(QuizTable)
      .set({ description: input.description, title: input.title })
      .where(eq(QuizTable.id, input.id));

    return Endpoint.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

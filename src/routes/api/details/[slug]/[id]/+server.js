import { eq } from "drizzle-orm";
import { string } from "valibot";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuizTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import {
  DetailsSlugIdGetInput,
  DetailsSlugIdGetOutput,
  DetailsSlugIdPostInput
} from "./types.js";

export const DetailsSlugIdServer = {
  get: Server.endpoint({
    input: { schema: DetailsSlugIdGetInput },
    outputs: [
      { schema: DetailsSlugIdGetOutput, status: 200 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    return Server.json({ params: input, quiz });
  }),

  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: DetailsSlugIdPostInput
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
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }

    await db
      .update(QuizTable)
      .set({ description: input.description, title: input.title })
      .where(eq(QuizTable.id, input.id));

    return Server.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

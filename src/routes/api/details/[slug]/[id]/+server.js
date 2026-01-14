import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuizTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import {
  endpoint,
  json,
  redirect,
  text
} from "../../../../../lib/evikit/server.js";
import { DetailsSlugIdGet, DetailsSlugIdPost } from "./types.js";

export const DetailsSlugIdServer = {
  get: endpoint(DetailsSlugIdGet, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    return json({ params: input, quiz });
  }),

  post: endpoint(DetailsSlugIdPost, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }

    await db
      .update(QuizTable)
      .set({ description: input.description, title: input.title })
      .where(eq(QuizTable.id, input.id));

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuizTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import { DetailsSlugIdGet, DetailsSlugIdPost } from "./types.js";

export const DetailsSlugIdServer = {
  get: Server.endpoint(DetailsSlugIdGet, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    return Server.json({ params: input, quiz });
  }),

  post: Server.endpoint(DetailsSlugIdPost, async ({ input }) => {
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

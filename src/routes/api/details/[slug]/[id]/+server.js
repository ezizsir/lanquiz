import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import * as schema from "../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../lib/evikit/i18n.js";
import {
  endpoint,
  json,
  redirect,
  text
} from "../../../../../lib/evikit/server.js";
import { DetailsSlugIdGet, DetailsSlugIdPost } from "./types.js";

export const DetailsSlugIdServer = {
  get: endpoint(DetailsSlugIdGet, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 404);
    }
    return json({ params: input, quiz });
  }),

  post: endpoint(DetailsSlugIdPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 404);
    }

    await db
      .update(schema.Quiz)
      .set({ description: input.description, title: input.title })
      .where(eq(schema.Quiz.id, input.id));

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

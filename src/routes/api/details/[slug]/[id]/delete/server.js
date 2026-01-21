import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import * as schema from "../../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../../lib/evikit/i18n.js";
import {
  endpoint,
  redirect,
  text
} from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdDeletePost } from "./types.js";

export const DetailsSlugIdDeleteServer = {
  post: endpoint(DetailsSlugIdDeletePost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = await dbSelect();

    const quiz = Quiz.find((quiz) => quiz.id == input.id);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 404);
    }

    await db.delete(schema.Quiz).where(eq(schema.Quiz.id, quiz.id));

    return redirect("/", 302);
  })
};

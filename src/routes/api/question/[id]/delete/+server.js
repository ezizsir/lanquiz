import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuestionTable } from "../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../../../lib/evikit/server.js";
import { QuestionIdDeletePost } from "./types.js";

export const QuestionIdDeleteServer = {
  post: endpoint(QuestionIdDeletePost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = await dbSelect();

    const found = Quiz.flatMap((quiz) =>
      quiz.Question.flatMap((question) =>
        question.id == input.id ? { question, quiz } : undefined
      )
    )
      .filter(Boolean)
      .at(0);
    if (!found) {
      return text(i18n.gettext("Question not found"), 404);
    }

    const { question, quiz } = found;
    await db.delete(QuestionTable).where(eq(QuestionTable.id, question.id));

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

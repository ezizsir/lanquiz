import { db, dbSelect } from "../../../lib/db/index.js";
import { QuestionTable } from "../../../lib/db/schema.js";
import { getI18n } from "../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../lib/evikit/server.js";
import { QuestionPost } from "./types.js";

export const QuestionServer = {
  post: endpoint(QuestionPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.quizId);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 400);
    }
    await db.insert(QuestionTable).values({
      priority: quiz.Question.length,
      question: "?",
      quizId: quiz.id,
      time: 60e3
    });
    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

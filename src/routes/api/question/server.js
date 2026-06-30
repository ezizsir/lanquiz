import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db, dbSelect } from "../../../lib/db/index.js";
import { QuestionPost } from "./types.js";

export const QuestionServer = {
  post: endpoint(QuestionPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.quizId);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 400);
    }
    db.Question.upsert({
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

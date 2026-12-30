import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";
import { ok } from "node:assert/strict";

import {
  db,
  selectQuestionById,
  selectQuestionsByQuizId,
  selectQuizById
} from "../../../../../lib/db/index.js";
import { QuestionIdAfterPost } from "./types.js";

export const QuestionIdAfterServer = {
  post: endpoint(QuestionIdAfterPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);

    const question = selectQuestionById(input.id);
    const quiz = question ? selectQuizById(question.quizId) : undefined;
    if (!question || !quiz) {
      return text(i18n.gettext("Question not found"), 404);
    }

    const Question = selectQuestionsByQuizId(quiz.id).sort(
      (a, b) => a.priority - b.priority
    );
    const [moved] = Question.splice(
      Question.findIndex(({ id }) => id == question.id),
      1
    );
    ok(moved);

    if (input.after) {
      const after = Question.find((question) => question.id == input.after);
      if (!after) {
        return text(i18n.gettext("Second question not found"), 404);
      }
      Question.splice(Question.indexOf(after) + 1, 0, moved);
    } else {
      Question.unshift(moved);
    }

    for (const { id, priority } of Question.map(({ id }, priority) => ({
      id,
      priority
    }))) {
      db.Question.update({ id, set: { priority } });
    }

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

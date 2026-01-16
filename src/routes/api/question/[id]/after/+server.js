import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuestionTable } from "../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../../../lib/evikit/server.js";
import { QuestionIdAfterPost } from "./types.js";

export const QuestionIdAfterServer = {
  post: endpoint(QuestionIdAfterPost, async ({ input }) => {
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
    const Question = quiz.Question.sort((a, b) => a.priority - b.priority);
    Question.splice(Question.indexOf(question), 1);

    if (input.after) {
      const after = Question.find((question) => question.id == input.after);
      if (!after) {
        return text(i18n.gettext("Second question not found"), 404);
      }
      Question.splice(Question.indexOf(after) + 1, 0, question);
    } else {
      Question.unshift(question);
    }

    for (const { id, priority } of Question.map(({ id }, priority) => ({
      id,
      priority
    }))) {
      await db
        .update(QuestionTable)
        .set({ priority })
        .where(eq(QuestionTable.id, id));
    }

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../lib/db/index.js";
import { ChoiceTable, QuestionTable } from "../../../../lib/db/schema.js";
import { getI18n } from "../../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../../lib/evikit/server.js";
import { QuestionIdPost } from "./types.js";

export const QuestionIdServer = {
  post: endpoint(QuestionIdPost, async ({ input }) => {
    const inputAnswer = (
      typeof input.answer == "string"
        ? [["0", input.answer]]
        : Object.entries(input.answer)
    ).map(([, value]) => value);
    const inputCorrect = (
      typeof input.correct == "string"
        ? [["0", input.correct]]
        : typeof input.correct == "object"
          ? Object.entries(input.correct)
          : []
    ).map(([, value]) => value);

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
    const Choice = question.Choice.sort((a, b) => a.priority - b.priority);

    await db
      .update(QuestionTable)
      .set({ question: input.question, time: Number(input.time) })
      .where(eq(QuestionTable.id, input.id));

    for (const { id, priority } of [
      ...Choice,
      ...Array.from({ length: 4 })
        .map(() => ({ answer: "", correct: 0, id: undefined }))
        .slice(question.Choice.length)
    ].map((choice, priority) => ({ ...choice, priority }))) {
      const answer = inputAnswer.at(priority);
      const correct = inputCorrect.find((value) => Number(value) == priority)
        ? 1
        : 0;
      if (answer) {
        if (id) {
          await db
            .update(ChoiceTable)
            .set({ answer, correct, priority })
            .where(eq(ChoiceTable.id, id));
        } else {
          await db
            .insert(ChoiceTable)
            .values({ answer, correct, priority, questionId: input.id });
        }
      } else if (id) {
        await db.delete(ChoiceTable).where(eq(ChoiceTable.id, id));
      }
    }
    for (const { id } of Choice.slice(inputAnswer.length)) {
      await db.delete(ChoiceTable).where(eq(ChoiceTable.id, id));
    }

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

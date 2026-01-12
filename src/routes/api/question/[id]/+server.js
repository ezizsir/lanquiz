import { eq } from "drizzle-orm";
import { string } from "valibot";

import { Endpoint } from "../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../../lib/server/db/index.js";
import {
  ChoiceTable,
  QuestionTable
} from "../../../../lib/server/db/schema.js";
import { apiQuestionIdInput } from "./$types.js";

export const apiQuestionIdServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiQuestionIdInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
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

    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const found = Quiz.flatMap((quiz) =>
      quiz.Question.flatMap((question) =>
        question.id == input.id ? { question, quiz } : undefined
      )
    )
      .filter(Boolean)
      .at(0);
    if (!found) {
      return Endpoint.text(
        intl.formatMessage({ id: "Question not found" }),
        404
      );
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

    return Endpoint.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

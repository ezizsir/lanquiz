import { eq } from "drizzle-orm";
import { string } from "valibot";

import { Endpoint } from "../../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { QuestionTable } from "../../../../../lib/server/db/schema.js";
import { apiQuestionIdAfterInput } from "./$types.js";

export const apiQuestionIdAfterServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiQuestionIdAfterInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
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
    const Question = quiz.Question.sort((a, b) => a.priority - b.priority);
    Question.splice(Question.indexOf(question), 1);

    if (input.after) {
      const after = Question.find((question) => question.id == input.after);
      if (!after) {
        return Endpoint.text(
          intl.formatMessage({ id: "Second question not found" }),
          404
        );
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

    return Endpoint.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

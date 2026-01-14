import { eq } from "drizzle-orm";
import { string } from "valibot";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuestionTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import { QuestionIdAfterInput } from "./types.js";

export const QuestionIdAfterServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: QuestionIdAfterInput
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
      return Server.text(intl.formatMessage({ id: "Question not found" }), 404);
    }

    const { question, quiz } = found;
    const Question = quiz.Question.sort((a, b) => a.priority - b.priority);
    Question.splice(Question.indexOf(question), 1);

    if (input.after) {
      const after = Question.find((question) => question.id == input.after);
      if (!after) {
        return Server.text(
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

    return Server.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

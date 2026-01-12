import { eq } from "drizzle-orm";
import { string } from "valibot";

import { Endpoint } from "../../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { QuestionTable } from "../../../../../lib/server/db/schema.js";
import { apiQuestionIdDeleteInput } from "./$types.js";

export const apiQuestionIdDeleteServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiQuestionIdDeleteInput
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
    await db.delete(QuestionTable).where(eq(QuestionTable.id, question.id));

    return Endpoint.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

import { string } from "valibot";

import { Endpoint } from "../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../lib/server/db/index.js";
import { QuestionTable } from "../../../lib/server/db/schema.js";
import { apiQuestionPostInput } from "./$types.js";

export const apiQuestionServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiQuestionPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.quizId);
    if (!quiz) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 400);
    }
    await db.insert(QuestionTable).values({
      priority: quiz.Question.length,
      question: "?",
      quizId: quiz.id,
      time: 60e3
    });
    return Endpoint.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

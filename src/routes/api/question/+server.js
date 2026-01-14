import { db, dbSelect } from "../../../lib/db/index.js";
import { QuestionTable } from "../../../lib/db/schema.js";
import { getIntl } from "../../../lib/evikit/intl.js";
import { Server } from "../../../lib/evikit/server.js";
import { QuestionPost } from "./types.js";

export const QuestionServer = {
  post: Server.endpoint(QuestionPost, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.quizId);
    if (!quiz) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 400);
    }
    await db.insert(QuestionTable).values({
      priority: quiz.Question.length,
      question: "?",
      quizId: quiz.id,
      time: 60e3
    });
    return Server.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

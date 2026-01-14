import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { QuestionTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import { QuestionIdDeletePost } from "./types.js";

export const QuestionIdDeleteServer = {
  post: Server.endpoint(QuestionIdDeletePost, async ({ input }) => {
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
    await db.delete(QuestionTable).where(eq(QuestionTable.id, question.id));

    return Server.redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

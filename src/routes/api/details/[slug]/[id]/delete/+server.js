import { eq } from "drizzle-orm";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import { QuizTable } from "../../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import {
  endpoint,
  redirect,
  text
} from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdDeletePost } from "./types.js";

export const DetailsSlugIdDeleteServer = {
  post: endpoint(DetailsSlugIdDeletePost, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();

    const quiz = Quiz.find((quiz) => quiz.id == input.id);
    if (!quiz) {
      return text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }

    await db.delete(QuizTable).where(eq(QuizTable.id, quiz.id));

    return redirect("/", 302);
  })
};

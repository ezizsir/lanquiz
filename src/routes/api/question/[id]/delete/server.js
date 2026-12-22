import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { removeImageIfUnused } from "../../../../../lib/image.js";
import { QuestionIdDeletePost } from "./types.js";

export const QuestionIdDeleteServer = {
  post: endpoint(QuestionIdDeletePost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = dbSelect();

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
    const { imageId } = question;
    db.Question.delete({ id: question.id });
    await removeImageIfUnused(imageId);

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

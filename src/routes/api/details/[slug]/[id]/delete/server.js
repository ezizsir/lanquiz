import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import {
  db,
  selectQuestionsByQuizId,
  selectQuizById
} from "../../../../../../lib/db/index.js";
import { removeImageIfUnused } from "../../../../../../lib/image.js";
import { DetailsSlugIdDeletePost } from "./types.js";

export const DetailsSlugIdDeleteServer = {
  post: endpoint(DetailsSlugIdDeletePost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const quiz = selectQuizById(input.id);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 404);
    }
    const imageIds = [
      quiz.coverId,
      quiz.themeId,
      ...selectQuestionsByQuizId(quiz.id).map(({ imageId }) => imageId)
    ];

    db.Quiz.delete({ id: quiz.id });
    for (const imageId of imageIds) {
      await removeImageIfUnused(imageId);
    }

    return redirect("/", 302);
  })
};

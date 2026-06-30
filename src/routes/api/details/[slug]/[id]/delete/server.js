import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import { DetailsSlugIdDeletePost } from "./types.js";

export const DetailsSlugIdDeleteServer = {
  post: endpoint(DetailsSlugIdDeletePost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = dbSelect();

    const quiz = Quiz.find((quiz) => quiz.id == input.id);
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 404);
    }

    db.Quiz.delete({ id: quiz.id });

    return redirect("/", 302);
  })
};

import { ok } from "node:assert/strict";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { PickTable } from "../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../../../lib/evikit/server.js";
import { PlayIdPickPost } from "./types.js";

export const PlayIdPickServer = {
  post: endpoint(PlayIdPickPost, async ({ input }) => {
    const { choiceId } = input;
    const i18n = await getI18n(input.lang);
    const { now, Quiz } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ Play }) => Play.some(({ id }) => id == input.id))
    );
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 400);
    }
    const host = quiz.Host.find(({ Play }) =>
      Play.some(({ id }) => id == input.id)
    );
    ok(host);
    const play = host.Play.find(({ id }) => id == input.id);
    ok(play);
    const question = host.question;
    if (!question) {
      return text(i18n.gettext("No active question"), 400);
    }
    if (!question.Choice.some(({ id }) => id == choiceId)) {
      return text(i18n.gettext("Answer not found"), 400);
    }
    if (question.expired) {
      return text(i18n.gettext("No time left"), 400);
    }
    if (
      question.Choice.some(({ id }) =>
        play.Pick.some(({ choiceId }) => choiceId == id)
      )
    ) {
      return text(i18n.gettext("Already picked"), 400);
    }
    await db
      .insert(PickTable)
      .values({ choiceId, createdAt: now, playId: input.id });
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302);
  })
};

import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db, selectPlayPickContext } from "../../../../../lib/db/index.js";
import { PlayIdPickPost } from "./types.js";

export const PlayIdPickServer = {
  post: endpoint(PlayIdPickPost, async ({ input }) => {
    const { choiceId } = input;
    const i18n = await getI18n(input.lang);
    const context = selectPlayPickContext(input.id);
    if (!context) {
      return text(i18n.gettext("Quiz not found"), 400);
    }
    const { ask, picks, play, question } = context;
    if (!question || !ask) {
      return text(i18n.gettext("No active question"), 400);
    }
    const now = Date.now();
    const choiceIds = new Set(question.Choice.map(({ id }) => String(id)));
    if (!choiceIds.has(String(choiceId))) {
      return text(i18n.gettext("Answer not found"), 400);
    }
    if (ask.createdAt <= now - question.time || ask.revealedAt) {
      return text(i18n.gettext("No time left"), 400);
    }
    if (picks.some((pick) => choiceIds.has(String(pick.choiceId)))) {
      return text(i18n.gettext("Already picked"), 400);
    }
    db.Pick.upsert({ choiceId, createdAt: now, playId: play.id });
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302);
  })
};

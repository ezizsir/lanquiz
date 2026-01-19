import { eq } from "drizzle-orm";
import { ok } from "node:assert/strict";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import * as schema from "../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../../../lib/evikit/server.js";
import { PlayIdUserPost } from "./types.js";

export const PlayIdUserServer = {
  post: endpoint(PlayIdUserPost, async ({ input }) => {
    const { name, nick } = input;
    const i18n = await getI18n(input.lang);
    const { Quiz, User } = await dbSelect();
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
    const user = User.find(({ id }) => id == play.userId);
    ok(user);
    if (nick) {
      await db
        .update(schema.User)
        .set({ nick })
        .where(eq(schema.User.id, user.id));
    }
    if (name) {
      await db
        .update(schema.User)
        .set({ name })
        .where(eq(schema.User.id, user.id));
    }
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302);
  })
};

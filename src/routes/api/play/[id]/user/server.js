import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db, selectPlayUser } from "../../../../../lib/db/index.js";
import { PlayIdUserPost } from "./types.js";

export const PlayIdUserServer = {
  post: endpoint(PlayIdUserPost, async ({ input }) => {
    const { name, nick } = input;
    const i18n = await getI18n(input.lang);
    const found = selectPlayUser(input.id);
    if (!found) {
      return text(i18n.gettext("Quiz not found"), 400);
    }
    const { play, user } = found;
    if (nick != undefined) {
      db.User.update({ id: user.id, set: { nick } });
    }
    if (name != undefined) {
      db.User.update({ id: user.id, set: { name } });
    }
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302);
  })
};

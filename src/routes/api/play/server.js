import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { selectHostByPin, selectPlayById } from "../../../lib/db/index.js";
import { joinPlay } from "../../../lib/join.js";
import { PlayPost } from "./types.js";

export const PlayServer = {
  post: endpoint(PlayPost, async ({ input }) => {
    const { hostPin } = input;
    const i18n = await getI18n(input.lang);
    const host = selectHostByPin(Number(hostPin));
    if (!host) {
      return text(i18n.gettext("Quiz not found by PIN"), 400);
    }
    if (input.playId) {
      const ongoing = selectPlayById(input.playId);
      if (!ongoing || ongoing.hostPin != host.pin) {
        return text(i18n.gettext("Ongoing play not found by PIN"), 400);
      }
      return redirect(`/play/${encodeURIComponent(input.playId)}`, 302);
    }
    const play = joinPlay({ host, now: Date.now() });
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302, {
      cookies: { playId: { value: play.id } }
    });
  })
};

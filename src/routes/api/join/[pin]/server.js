import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { selectHostByPin, selectPlayById } from "../../../../lib/db/index.js";
import { joinPlay } from "../../../../lib/join.js";
import { JoinPinGet } from "./types.js";

export const JoinPinServer = {
  get: endpoint(JoinPinGet, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const host = selectHostByPin(Number(input.pin));
    if (!host) {
      return text(i18n.gettext("Quiz not found by PIN"), 404);
    }
    const ongoing = input.playId ? selectPlayById(input.playId) : undefined;
    if (ongoing && ongoing.hostPin == host.pin) {
      return redirect(`/play/${encodeURIComponent(ongoing.id)}`, 302);
    }
    const play = joinPlay({ host, now: Date.now() });
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302, {
      cookies: { playId: { value: play.id } }
    });
  })
};

import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db } from "../../../../../lib/db/index.js";
import { HostPinKickPost } from "./types.js";

export const HostPinKickServer = {
  post: endpoint(HostPinKickPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const [host] = db.Host.select({ pin: Number(input.pin) });
    if (!host) {
      return text(i18n.gettext("Quiz not found by PIN"), 400);
    }
    const [play] = db.Play.select({ id: input.playId });
    if (!play || play.hostPin != host.pin) {
      return text(i18n.gettext("Quiz not found by PIN"), 400);
    }
    db.Pick.delete({ playId: play.id });
    db.Play.delete({ id: play.id });
    return redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

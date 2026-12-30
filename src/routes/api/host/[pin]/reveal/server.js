import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db } from "../../../../../lib/db/index.js";
import { HostPinRevealPost } from "./types.js";

export const HostPinRevealServer = {
  post: endpoint(HostPinRevealPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const [host] = db.Host.select({ pin: Number(input.pin) });
    if (!host) {
      return text(i18n.gettext("Quiz not found by PIN"), 400);
    }
    const ask = db.Ask.select({ hostPin: host.pin })
      .sort((a, b) => a.createdAt - b.createdAt)
      .at(-1);
    if (!ask) {
      return text(i18n.gettext("No active question"), 400);
    }
    if (!ask.revealedAt) {
      db.Ask.update({ id: ask.id, set: { revealedAt: Date.now() } });
    }
    return redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

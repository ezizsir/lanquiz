import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";

import { db, selectNextQuestion } from "../../../../../lib/db/index.js";
import { HostPinAskPost } from "./types.js";

export const HostPinAskServer = {
  post: endpoint(HostPinAskPost, async ({ input }) => {
    const inputPin = Number(input.pin);
    const i18n = await getI18n(input.lang);
    const found = selectNextQuestion(inputPin);
    if (!found) {
      return text(i18n.gettext("Quiz not found by PIN"), 400);
    }
    const { host, question } = found;
    if (!question) {
      return text(i18n.gettext("No more questions in quiz"), 400);
    }
    db.Ask.upsert({
      createdAt: Date.now(),
      hostPin: host.pin,
      questionId: question.id
    });
    return redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

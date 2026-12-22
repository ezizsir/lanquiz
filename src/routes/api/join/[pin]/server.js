import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";
import { ok } from "node:assert/strict";

import { dbSelect } from "../../../../lib/db/index.js";
import { joinPlay } from "../../../../lib/join.js";
import { JoinPinGet } from "./types.js";

export const JoinPinServer = {
  get: endpoint(JoinPinGet, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { now, Quiz } = dbSelect();
    const inputPin = Number(input.pin);
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ pin }) => pin == inputPin)
    );
    if (!quiz) {
      return text(i18n.gettext("Quiz not found by PIN"), 404);
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const ongoing = host.Play.find(({ id }) => id == input.playId);
    if (ongoing) {
      return redirect(`/play/${encodeURIComponent(ongoing.id)}`, 302);
    }
    const play = joinPlay({ host, now });
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302, {
      cookies: { playId: { value: play.id } }
    });
  })
};

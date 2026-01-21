import { ok } from "node:assert/strict";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import * as schema from "../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../lib/evikit/i18n.js";
import { endpoint, redirect, text } from "../../../../../lib/evikit/server.js";
import { HostPinAskPost } from "./types.js";

export const HostPinAskServer = {
  post: endpoint(HostPinAskPost, async ({ input }) => {
    const inputPin = Number(input.pin);
    const i18n = await getI18n(input.lang);
    const { now, Quiz } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.find(({ pin }) => pin == inputPin)
    );
    if (!quiz) {
      return text(i18n.gettext("Quiz not found by PIN"), 400);
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    const question = unasked.shift();
    if (!question) {
      return text(i18n.gettext("No more questions in quiz"), 400);
    }
    await db
      .insert(schema.Ask)
      .values({ createdAt: now, hostPin: host.pin, questionId: question.id });
    return redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

import { ok } from "node:assert/strict";

import { dbSelect } from "../../../../lib/db/index.js";
import { getI18n } from "../../../../lib/evikit/i18n.js";
import { endpoint, json, text } from "../../../../lib/evikit/server.js";
import { HostPinGet } from "./types.js";

export const HostPinServer = {
  get: endpoint(HostPinGet, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { Quiz } = await dbSelect();
    const inputPin = Number(input.pin);
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ pin }) => pin == inputPin)
    );
    if (!quiz) {
      return text(i18n.gettext("Quiz not found"), 404);
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    return json({ host, quiz, unasked });
  })
};

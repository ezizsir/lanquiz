import { ok } from "node:assert/strict";
import { string } from "valibot";

import { dbSelect } from "../../../../lib/db/index.js";
import { getIntl } from "../../../../lib/evikit/intl.js";
import { Server } from "../../../../lib/evikit/server.js";
import { HostPinGetInput, HostPinGetOutput } from "./types.js";

export const HostPinServer = {
  get: Server.endpoint({
    input: { schema: HostPinGetInput },
    outputs: [
      { schema: HostPinGetOutput, status: 200 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const inputPin = Number(input.pin);
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ pin }) => pin == inputPin)
    );
    if (!quiz) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    return Server.json({ host, quiz, unasked });
  })
};

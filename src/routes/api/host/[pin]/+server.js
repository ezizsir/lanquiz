import { ok } from "node:assert/strict";
import { string } from "valibot";

import { Endpoint } from "../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../lib/evikit/intl.js";
import { dbSelect } from "../../../../lib/server/db/index.js";
import { apiHostPinGetInput, apiHostPinGetOutput } from "./$types.js";

export const apiHostPinServer = {
  get: Endpoint.build({
    input: { schema: apiHostPinGetInput },
    outputs: [
      { schema: apiHostPinGetOutput, status: 200 },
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
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    return Endpoint.json({ host, quiz, unasked });
  })
};

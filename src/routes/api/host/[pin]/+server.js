import { ok } from "node:assert/strict";
import { string } from "valibot";

import { getIntl } from "../../../../lib/intl.js";
import { dbContent, dbSelect } from "../../../../lib/server/db/index.js";
import { Endpoint } from "../../../../lib/server/endpoint.js";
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
    const { Content } = await dbContent({
      imageIds: [quiz.theme?.id, host.question?.Image?.id]
    });
    return Endpoint.json({ Content, host, quiz, unasked });
  })
};

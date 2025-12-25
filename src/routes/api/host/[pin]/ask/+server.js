import shuffle from "lodash/shuffle.js";
import { ok } from "node:assert/strict";
import { string } from "valibot";

import { getIntl } from "../../../../../lib/intl.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { AskTable } from "../../../../../lib/server/db/schema.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import { apiHostPinAskPostInput } from "./$types.js";

export const apiHostPinAskServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiHostPinAskPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const inputPin = Number(input.pin);
    const intl = await getIntl([input.lang]);
    const { now, Quiz } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.find(({ pin }) => pin == inputPin)
    );
    if (!quiz) {
      return Endpoint.text(
        intl.formatMessage({ id: "Quiz not found by PIN" }),
        400
      );
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    const question = shuffle(unasked).pop();
    if (!question) {
      return Endpoint.text(
        intl.formatMessage({ id: "No more questions in quiz" }),
        400
      );
    }
    await db
      .insert(AskTable)
      .values({ createdAt: now, hostPin: host.pin, questionId: question.id });
    return Endpoint.redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

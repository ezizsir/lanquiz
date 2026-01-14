import { ok } from "node:assert/strict";
import { string } from "valibot";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { AskTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import { HostPinAskPostInput } from "./types.js";

export const HostPinAskServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: HostPinAskPostInput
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
      return Server.text(
        intl.formatMessage({ id: "Quiz not found by PIN" }),
        400
      );
    }
    const host = quiz.Host.find(({ pin }) => pin == inputPin);
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    const question = unasked.shift();
    if (!question) {
      return Server.text(
        intl.formatMessage({ id: "No more questions in quiz" }),
        400
      );
    }
    await db
      .insert(AskTable)
      .values({ createdAt: now, hostPin: host.pin, questionId: question.id });
    return Server.redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

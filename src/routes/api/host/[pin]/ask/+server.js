import { ez } from "express-zod-api";
import createHttpError from "http-errors";
import shuffle from "lodash/shuffle.js";

import { getIntl } from "../../../../../lib/intl.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { AskTable } from "../../../../../lib/server/db/schema.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import { apiHostPinAskPostInput, apiHostPinAskPostOutput } from "./$types.js";

export const apiHostPinAskServer = {
  post: Endpoint.build({
    handler: async ({ input }) => {
      const inputPin = Number(input.pin);
      const intl = await getIntl([input.lang]);
      const { now, Quiz } = await dbSelect();
      const quiz = Quiz.find(({ Host }) =>
        Host.find(({ pin }) => pin == inputPin)
      );
      if (!quiz) {
        throw createHttpError(
          400,
          intl.formatMessage({ id: "Quiz not found by PIN" })
        );
      }
      const host = quiz.Host.find(({ pin }) => pin == inputPin);
      if (!host) {
        throw createHttpError(500);
      }
      const unasked = quiz.Question.filter(
        ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
      );
      const question = shuffle(unasked).pop();
      if (!question) {
        throw createHttpError(
          400,
          intl.formatMessage({ id: "No more questions in quiz" })
        );
      }
      await db
        .insert(AskTable)
        .values({ createdAt: now, hostPin: host.pin, questionId: question.id });
      return {
        location: `/host/${encodeURIComponent(host.pin)}`
      };
    },
    input: ez.form(apiHostPinAskPostInput.shape),
    output: apiHostPinAskPostOutput
  })
};

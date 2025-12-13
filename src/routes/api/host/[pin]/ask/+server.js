import { ez } from "express-zod-api";
import createHttpError from "http-errors";
import shuffle from "lodash/shuffle.js";

import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { AskTable } from "../../../../../lib/server/db/schema.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import { apiHostPinAskPostInput, apiHostPinAskPostOutput } from "./$types.js";

export const apiHostPinAskServer = {
  post: Endpoint.build({
    handler: async ({ input }) => {
      const inputPin = Number(input.pin);
      const { now, Quiz } = await dbSelect();
      const quiz = Quiz.find(({ Host }) =>
        Host.find(({ pin }) => pin == inputPin),
      );
      if (!quiz) {
        throw createHttpError(400, "Quiz not found by PIN");
      }
      const host = quiz.Host.find(({ pin }) => pin == inputPin);
      if (!host) {
        throw createHttpError(500);
      }
      const unasked = quiz.Question.filter(
        ({ id }) => !host.Ask.some(({ questionId }) => questionId == id),
      );
      const question = shuffle(unasked).pop();
      if (!question) {
        throw createHttpError(400, "No more questions in quiz");
      }
      await db
        .insert(AskTable)
        .values({ createdAt: now, hostPin: host.pin, questionId: question.id });
      return {
        location: `/${encodeURIComponent(input.lang)}/host/${encodeURIComponent(host.pin)}`,
      };
    },
    input: ez.form(apiHostPinAskPostInput.shape),
    output: apiHostPinAskPostOutput,
  }),
};

import createHttpError from "http-errors";

import { dbContent, dbSelect } from "../../../../lib/server/db/index.js";
import { Endpoint } from "../../../../lib/server/endpoint.js";
import { apiHostPinGetInput, apiHostPinGetOutput } from "./$types.js";

export const apiHostPinServer = {
  get: Endpoint.build({
    handler: async ({ input }) => {
      const { Quiz } = await dbSelect();
      const inputPin = Number(input.pin);
      const quiz = Quiz.find(({ Host }) =>
        Host.some(({ pin }) => pin == inputPin),
      );
      if (!quiz) {
        throw createHttpError(404);
      }
      const { Content } = await dbContent({
        imageIds: [
          quiz.theme?.id,
          ...quiz.Question.map(({ Image }) => Image?.id),
        ],
      });
      const host = quiz.Host.find(({ pin }) => pin == inputPin);
      if (!host) {
        throw createHttpError(500);
      }
      const unasked = quiz.Question.filter(
        ({ id }) => !host.Ask.some(({ questionId }) => questionId == id),
      );
      return { Content, host, quiz, unasked };
    },
    input: apiHostPinGetInput,
    output: apiHostPinGetOutput,
  }),
};

import createHttpError from "http-errors";

import { getIntl } from "../../../../lib/intl.js";
import { dbContent, dbSelect } from "../../../../lib/server/db/index.js";
import { Endpoint } from "../../../../lib/server/endpoint.js";
import { apiPlayIdGetInput, apiPlayIdGetOutput } from "./$types.js";

export const apiPlayIdServer = {
  get: Endpoint.build({
    handler: async ({ input }) => {
      const intl = await getIntl([input.lang]);
      const { Quiz, User } = await dbSelect();
      const quiz = Quiz.find(({ Host }) =>
        Host.some(({ Play }) => Play.some(({ id }) => id == input.id))
      );
      if (!quiz) {
        throw createHttpError(
          404,
          intl.formatMessage({ id: "Quiz not found" })
        );
      }
      const { Content } = await dbContent({
        imageIds: [
          quiz.theme?.id,
          ...quiz.Question.map(({ Image }) => Image?.id)
        ]
      });
      const host = quiz.Host.find(({ Play }) =>
        Play.some(({ id }) => id == input.id)
      );
      if (!host) {
        throw createHttpError(500);
      }
      const unasked = quiz.Question.filter(
        ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
      );
      const play = host.Play.find(({ id }) => id == input.id);
      if (!play) {
        throw createHttpError(500);
      }
      const user = User.find(({ id }) => id == play.userId);
      if (!user) {
        throw createHttpError(500);
      }
      return { Content, host, quiz, unasked, user };
    },
    input: apiPlayIdGetInput,
    output: apiPlayIdGetOutput
  })
};

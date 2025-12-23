import createHttpError from "http-errors";

import { getIntl } from "../../../../../lib/intl.js";
import { dbContent, dbSelect } from "../../../../../lib/server/db/index.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import {
  apiDetailsSlugIdGetInput,
  apiDetailsSlugIdGetOutput
} from "./$types.js";

export const apiDetailsSlugIdServer = {
  get: Endpoint.build({
    handler: async ({ input }) => {
      const intl = await getIntl([input.lang]);
      const { Quiz } = await dbSelect();
      const quiz = Quiz.find(({ id }) => id == input.id);
      if (!quiz) {
        throw createHttpError(
          404,
          intl.formatMessage({ id: "Quiz not found" })
        );
      }
      const { Content } = await dbContent({
        imageIds: [
          quiz.cover?.id,
          quiz.theme?.id,
          ...quiz.Question.map(({ Image }) => Image?.id)
        ]
      });
      return { Content, params: input, quiz };
    },
    input: apiDetailsSlugIdGetInput,
    output: apiDetailsSlugIdGetOutput
  })
};

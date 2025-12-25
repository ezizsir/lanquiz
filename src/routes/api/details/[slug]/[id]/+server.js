import { string } from "valibot";

import { getIntl } from "../../../../../lib/intl.js";
import { dbContent, dbSelect } from "../../../../../lib/server/db/index.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import {
  apiDetailsSlugIdGetInput,
  apiDetailsSlugIdGetOutput
} from "./$types.js";

export const apiDetailsSlugIdServer = {
  get: Endpoint.build({
    input: { schema: apiDetailsSlugIdGetInput },
    outputs: [
      { schema: apiDetailsSlugIdGetOutput, status: 200 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();
    const quiz = Quiz.find(({ id }) => id == input.id);
    if (!quiz) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const { Content } = await dbContent({
      imageIds: [
        quiz.cover?.id,
        quiz.theme?.id,
        ...quiz.Question.map(({ Image }) => Image?.id)
      ]
    });
    return Endpoint.json({ Content, params: input, quiz });
  })
};

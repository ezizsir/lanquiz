import { ok } from "node:assert/strict";
import { string } from "valibot";

import { getIntl } from "../../../../lib/intl.js";
import { dbContent, dbSelect } from "../../../../lib/server/db/index.js";
import { Endpoint } from "../../../../lib/server/endpoint.js";
import { apiPlayIdGetInput, apiPlayIdGetOutput } from "./$types.js";

export const apiPlayIdServer = {
  get: Endpoint.build({
    input: { schema: apiPlayIdGetInput },
    outputs: [
      { schema: apiPlayIdGetOutput, status: 200 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz, User } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ Play }) => Play.some(({ id }) => id == input.id))
    );
    if (!quiz) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const host = quiz.Host.find(({ Play }) =>
      Play.some(({ id }) => id == input.id)
    );
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    const play = host.Play.find(({ id }) => id == input.id);
    ok(play);
    const user = User.find(({ id }) => id == play.userId);
    ok(user);
    const { Content } = await dbContent({
      imageIds: [quiz.theme?.id, host.question?.Image?.id]
    });
    return Endpoint.json({ Content, host, quiz, unasked, user });
  })
};

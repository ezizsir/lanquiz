import { ez } from "express-zod-api";
import createHttpError from "http-errors";

import { getLang } from "../../../../../lib/lang.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { PickTable } from "../../../../../lib/server/db/schema.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import { apiPlayIdPickPostInput, apiPlayIdPickPostOutput } from "./$types.js";

export const apiPlayIdPickServer = {
  post: Endpoint.build({
    handler: async ({ input }) => {
      const { choiceId, lang } = input;
      const t = getLang(lang);
      const { now, Quiz } = await dbSelect();
      const quiz = Quiz.find(({ Host }) =>
        Host.some(({ Play }) => Play.some(({ id }) => id == input.id)),
      );
      if (!quiz) {
        throw createHttpError(400, t("Quiz not found"));
      }
      const host = quiz.Host.find(({ Play }) =>
        Play.some(({ id }) => id == input.id),
      );
      if (!host) {
        throw createHttpError(500);
      }
      const play = host.Play.find(({ id }) => id == input.id);
      if (!play) {
        throw createHttpError(500);
      }
      if (
        !quiz.Question.some(({ Choice }) =>
          Choice.some(({ id }) => id == choiceId),
        )
      ) {
        throw createHttpError(400, t("Answer not found"));
      }
      await db
        .insert(PickTable)
        .values({ choiceId, createdAt: now, playId: input.id });
      return { location: `/${encodeURIComponent(lang)}/play/${play.id}` };
    },
    input: ez.form(apiPlayIdPickPostInput.shape),
    output: apiPlayIdPickPostOutput,
  }),
};

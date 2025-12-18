import { ez } from "express-zod-api";
import createHttpError from "http-errors";
import shuffle from "lodash/shuffle.js";

import { getIntl } from "../../../lib/intl.js";
import { db, dbSelect } from "../../../lib/server/db/index.js";
import { PlayTable, UserTable } from "../../../lib/server/db/schema.js";
import { Endpoint } from "../../../lib/server/endpoint.js";
import { apiPlayPostInput, apiPlayPostOutput } from "./$types.js";

export const apiPlayServer = {
  post: Endpoint.build({
    handler: async ({ input }) => {
      const { hostPin, lang } = input;
      const intl = await getIntl([lang]);
      const { now, Quiz } = await dbSelect();
      const quiz = Quiz.find(({ Host }) =>
        Host.some(({ pin }) => pin == Number(hostPin))
      );
      if (!quiz) {
        throw createHttpError(
          400,
          intl.formatMessage({ id: "Quiz not found by PIN" })
        );
      }
      const host = quiz.Host.find(({ pin }) => pin == Number(hostPin));
      if (!host) {
        throw createHttpError(500);
      }
      const [{ id: userId }] = await db
        .insert(UserTable)
        .values({
          createdAt: now,
          emoji: shuffle([
            "🐱",
            "🦊",
            "🐯",
            "🦬",
            "🐭",
            "🦔",
            "🐧",
            "🦆",
            "🦇",
            "🦖",
            "🐸",
            "🐞",
            "🐠",
            "🐍",
            "🐢",
            "🐻",
            "🐨"
          ]).shift()
        })
        .returning();
      const [{ id: playId }] = await db
        .insert(PlayTable)
        .values({ createdAt: now, hostPin: host.pin, userId })
        .returning();
      return {
        cookies: { playId },
        location: `/play/${encodeURIComponent(playId)}`
      };
    },
    input: ez.form(apiPlayPostInput.shape),
    output: apiPlayPostOutput
  })
};

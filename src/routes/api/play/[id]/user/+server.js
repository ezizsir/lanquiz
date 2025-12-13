import { eq } from "drizzle-orm";
import { ez } from "express-zod-api";
import createHttpError from "http-errors";

import { getLang } from "../../../../../lib/lang.js";
import { db, dbSelect } from "../../../../../lib/server/db/index.js";
import { UserTable } from "../../../../../lib/server/db/schema.js";
import { Endpoint } from "../../../../../lib/server/endpoint.js";
import { apiPlayIdUserPostInput, apiPlayIdUserPostOutput } from "./$types.js";

export const apiPlayIdUserServer = {
  post: Endpoint.build({
    handler: async ({ input }) => {
      const { lang, name, nick } = input;
      const t = getLang(lang);
      const { Quiz, User } = await dbSelect();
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
      const user = User.find(({ id }) => id == play.userId);
      if (!user) {
        throw createHttpError(500);
      }
      if (nick) {
        await db
          .update(UserTable)
          .set({ nick })
          .where(eq(UserTable.id, user.id));
      }
      if (name) {
        await db
          .update(UserTable)
          .set({ name })
          .where(eq(UserTable.id, user.id));
      }
      return { location: `/${encodeURIComponent(lang)}/play/${play.id}` };
    },
    input: ez.form(apiPlayIdUserPostInput.shape),
    output: apiPlayIdUserPostOutput,
  }),
};

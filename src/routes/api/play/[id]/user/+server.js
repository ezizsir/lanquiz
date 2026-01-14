import { eq } from "drizzle-orm";
import { ok } from "node:assert/strict";
import { string } from "valibot";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { UserTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import { PlayIdUserPostInput } from "./types.js";

export const PlayIdUserServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: PlayIdUserPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const { lang, name, nick } = input;
    const intl = await getIntl([lang]);
    const { Quiz, User } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ Play }) => Play.some(({ id }) => id == input.id))
    );
    if (!quiz) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 400);
    }
    const host = quiz.Host.find(({ Play }) =>
      Play.some(({ id }) => id == input.id)
    );
    ok(host);
    const play = host.Play.find(({ id }) => id == input.id);
    ok(play);
    const user = User.find(({ id }) => id == play.userId);
    ok(user);
    if (nick) {
      await db.update(UserTable).set({ nick }).where(eq(UserTable.id, user.id));
    }
    if (name) {
      await db.update(UserTable).set({ name }).where(eq(UserTable.id, user.id));
    }
    return Server.redirect(`/play/${encodeURIComponent(play.id)}`, 302);
  })
};

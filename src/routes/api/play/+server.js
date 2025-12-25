import shuffle from "lodash/shuffle.js";
import { ok } from "node:assert/strict";
import { string } from "valibot";

import { getIntl } from "../../../lib/intl.js";
import { db, dbSelect } from "../../../lib/server/db/index.js";
import { PlayTable, UserTable } from "../../../lib/server/db/schema.js";
import { Endpoint } from "../../../lib/server/endpoint.js";
import { apiPlayPostInput } from "./$types.js";

export const apiPlayServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiPlayPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const { hostPin, lang } = input;
    const intl = await getIntl([lang]);
    const { now, Quiz } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ pin }) => pin == Number(hostPin))
    );
    if (!quiz) {
      return Endpoint.text(
        intl.formatMessage({ id: "Quiz not found by PIN" }),
        400
      );
    }
    const host = quiz.Host.find(({ pin }) => pin == Number(hostPin));
    ok(host);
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
    return Endpoint.redirect(`/play/${encodeURIComponent(playId)}`, 302);
  })
};

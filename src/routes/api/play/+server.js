import shuffle from "lodash/shuffle.js";
import { ok } from "node:assert/strict";
import { string } from "valibot";

import { db, dbSelect } from "../../../lib/db/index.js";
import { PlayTable, UserTable } from "../../../lib/db/schema.js";
import { getIntl } from "../../../lib/evikit/intl.js";
import { Server } from "../../../lib/evikit/server.js";
import { PlayPostInput } from "./types.js";

export const PlayServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: PlayPostInput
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
      return Server.text(
        intl.formatMessage({ id: "Quiz not found by PIN" }),
        400
      );
    }
    const host = quiz.Host.find(({ pin }) => pin == Number(hostPin));
    ok(host);
    if (input.playId) {
      const ongoing = host.Play.find(({ id }) => id == input.playId);
      if (!ongoing) {
        return Server.text(
          intl.formatMessage({ id: "Ongoing play not found by PIN" }),
          400
        );
      }
      return Server.redirect(`/play/${encodeURIComponent(input.playId)}`, 302);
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
    return Server.redirect(`/play/${encodeURIComponent(playId)}`, 302, {
      cookies: { playId: { value: playId } }
    });
  })
};

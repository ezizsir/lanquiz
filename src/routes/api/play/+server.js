import shuffle from "lodash/shuffle.js";
import { ok } from "node:assert/strict";

import { db, dbSelect } from "../../../lib/db/index.js";
import { PlayTable, UserTable } from "../../../lib/db/schema.js";
import { getIntl } from "../../../lib/evikit/intl.js";
import { endpoint, redirect, text } from "../../../lib/evikit/server.js";
import { PlayPost } from "./types.js";

export const PlayServer = {
  post: endpoint(PlayPost, async ({ input }) => {
    const { hostPin, lang } = input;
    const intl = await getIntl([lang]);
    const { now, Quiz } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ pin }) => pin == Number(hostPin))
    );
    if (!quiz) {
      return text(intl.formatMessage({ id: "Quiz not found by PIN" }), 400);
    }
    const host = quiz.Host.find(({ pin }) => pin == Number(hostPin));
    ok(host);
    if (input.playId) {
      const ongoing = host.Play.find(({ id }) => id == input.playId);
      if (!ongoing) {
        return text(
          intl.formatMessage({ id: "Ongoing play not found by PIN" }),
          400
        );
      }
      return redirect(`/play/${encodeURIComponent(input.playId)}`, 302);
    }
    const [user] = await db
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
    ok(user);
    const [play] = await db
      .insert(PlayTable)
      .values({ createdAt: now, hostPin: host.pin, userId: user.id })
      .returning();
    ok(play);
    return redirect(`/play/${encodeURIComponent(play.id)}`, 302, {
      cookies: { playId: { value: play.id } }
    });
  })
};

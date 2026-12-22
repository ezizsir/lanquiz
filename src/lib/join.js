import shuffle from "lodash/shuffle.js";
import { ok } from "node:assert/strict";

import { db } from "./db/index.js";

/** @param {{ host: { pin: number }, now: number }} props */
export function joinPlay({ host, now }) {
  const [user] = db.User.upsert({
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
  });
  ok(user);
  const [play] = db.Play.upsert({
    createdAt: now,
    hostPin: host.pin,
    userId: user.id
  });
  ok(play);
  return play;
}

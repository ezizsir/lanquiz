import { deepEqual, equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { joinPlay } from "../../lib/join.js";
import { temporary } from "../../lib/testing.js";

/**
 * @typedef {{ player: { id: string, userId: string } }} PlayEntry
 * @typedef {{ choiceId?: string, playId: string, status: "correct" | "wrong" | "none" }} ReviewPlayer
 * @typedef {{ choices: { choiceId: string, correct: boolean, count: number }[], players: ReviewPlayer[], questionId: string }} HostReview
 * @typedef {{ host: { Play: { id: string }[], question?: { id: string } | undefined }, review?: HostReview | undefined, stats?: unknown }} HostPayload
 */

/**
 * @param {string} url
 * @returns {Promise<HostPayload>}
 */
async function getHost(url) {
  const response = await fetch(url);
  equal(response.status, 200);
  return /** @type {HostPayload} */ (await response.json());
}

test("Host review shows correct, wrong and unanswered players plus choice counts.", async () => {
  const [quiz] = db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);
  after(() => {
    db.Quiz.delete({ id: quiz.id });
  });

  const [question] = db.Question.upsert({
    priority: 0,
    question: randomBytes(8).toString("hex"),
    quizId: quiz.id,
    time: 60e3
  });
  ok(question);
  after(() => {
    db.Question.delete({ id: question.id });
  });

  const choices = db.Choice.upsert(
    ...[0, 1, 2].map((priority) => ({
      answer: randomBytes(8).toString("hex"),
      correct: priority == 0 ? 1 : 0,
      priority,
      questionId: question.id
    }))
  );
  ok(choices.length == 3);
  const [correctChoice, wrongChoice, unusedChoice] = choices;
  ok(correctChoice);
  ok(wrongChoice);
  ok(unusedChoice);
  after(() => {
    db.Choice.delete({ id: choices.map(({ id }) => id) });
  });

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  const [host] = db.Host.upsert({
    createdAt: Date.now(),
    pin,
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Host.delete({ pin });
  });

  const [ask] = db.Ask.upsert({
    createdAt: Date.now(),
    hostPin: pin,
    questionId: question.id
  });
  ok(ask);
  after(() => {
    db.Ask.delete({ id: ask.id });
  });

  const playA = joinPlay({ host, now: Date.now() });
  const playB = joinPlay({ host, now: Date.now() });
  const playC = joinPlay({ host, now: Date.now() });
  /** @type {{ player: { id: string, userId: string } }[]} */
  const entries = [{ player: playA }, { player: playB }, { player: playC }];
  const playerA = entries[0];
  const playerB = entries[1];
  const playerC = entries[2];
  ok(playerA);
  ok(playerB);
  ok(playerC);
  after(() => {
    const playIds = entries.map(({ player }) => player.id);
    db.Pick.delete({ playId: playIds });
    db.Play.delete({ id: playIds });
    db.User.delete({ id: entries.map(({ player }) => player.userId) });
  });

  // A picks the correct answer first, then a stray duplicate pick later.
  // B picks a wrong answer. C does not pick at all.
  db.Pick.upsert(
    {
      choiceId: correctChoice.id,
      createdAt: ask.createdAt + 1000,
      playId: playerA.player.id
    },
    {
      choiceId: unusedChoice.id,
      createdAt: ask.createdAt + 2000,
      playId: playerA.player.id
    },
    {
      choiceId: wrongChoice.id,
      createdAt: ask.createdAt + 1500,
      playId: playerB.player.id
    }
  );

  const { origin } = await temporary({ api });
  const hostUrl = `${origin}/api/host/${encodeURIComponent(pin)}?lang=en`;

  const payload = await getHost(hostUrl);
  ok(payload.host.question);
  equal(payload.host.question.id, question.id);
  ok(payload.review);
  equal(payload.review.questionId, question.id);

  // One entry per play, first pick per question only.
  equal(payload.review.players.length, entries.length);
  const byPlayId = new Map(
    payload.review.players.map((row) => [row.playId, row])
  );
  deepEqual(byPlayId.get(playerA.player.id), {
    choiceId: correctChoice.id,
    playId: playerA.player.id,
    status: "correct"
  });
  deepEqual(byPlayId.get(playerB.player.id), {
    choiceId: wrongChoice.id,
    playId: playerB.player.id,
    status: "wrong"
  });
  const noneRow = byPlayId.get(playerC.player.id);
  deepEqual(noneRow, { playId: playerC.player.id, status: "none" });
  ok(noneRow && !("choiceId" in noneRow));

  // Choices in priority order with counts of counted picks only.
  deepEqual(payload.review.choices, [
    { choiceId: correctChoice.id, correct: true, count: 1 },
    { choiceId: wrongChoice.id, correct: false, count: 1 },
    { choiceId: unusedChoice.id, correct: false, count: 0 }
  ]);

  // The duplicate pick did not count for the unused choice.
  equal(payload.stats, undefined);
  equal(db.Pick.select({ playId: playerA.player.id }).length, 2);

  // C picks late: the host GET reflects the new pick without stale cache.
  db.Pick.upsert({
    choiceId: wrongChoice.id,
    createdAt: ask.createdAt + 3000,
    playId: playerC.player.id
  });
  const updated = await getHost(hostUrl);
  ok(updated.review);
  const updatedC = updated.review.players.find(
    ({ playId }) => playId == playerC.player.id
  );
  deepEqual(updatedC, {
    choiceId: wrongChoice.id,
    playId: playerC.player.id,
    status: "wrong"
  });
  deepEqual(updated.review.choices, [
    { choiceId: correctChoice.id, correct: true, count: 1 },
    { choiceId: wrongChoice.id, correct: false, count: 2 },
    { choiceId: unusedChoice.id, correct: false, count: 0 }
  ]);
});

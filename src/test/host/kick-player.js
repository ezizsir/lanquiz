import { deepEqual, equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { joinPlay } from "../../lib/join.js";
import { temporary } from "../../lib/testing.js";

/**
 * @typedef {{ host: { Play: { id: string, score: { streak: number, sum: number } }[], question?: { id: string } | undefined }, review?: { players: { playId: string, status: string }[] } | undefined }} HostPayload
 */

/**
 * @param {string} url
 * @param {Record<string, string>} fields
 */
async function postForm(url, fields) {
  return await fetch(url, {
    body: new URLSearchParams(fields).toString(),
    headers: {
      "accept-language": "en",
      "content-type": "application/x-www-form-urlencoded"
    },
    method: "POST",
    redirect: "manual"
  });
}

test("The host can kick a player mid-quiz without touching the others.", async () => {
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

  const [correctChoice, wrongChoice] = db.Choice.upsert(
    {
      answer: randomBytes(8).toString("hex"),
      correct: 1,
      priority: 0,
      questionId: question.id
    },
    {
      answer: randomBytes(8).toString("hex"),
      correct: 0,
      priority: 1,
      questionId: question.id
    }
  );
  ok(correctChoice);
  ok(wrongChoice);
  after(() => {
    db.Choice.delete({ id: [correctChoice.id, wrongChoice.id] });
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

  const play0 = joinPlay({ host, now: Date.now() });
  const play1 = joinPlay({ host, now: Date.now() });
  after(() => {
    const playIds = [play0.id, play1.id];
    db.Pick.delete({ playId: playIds });
    db.Play.delete({ id: playIds });
    db.User.delete({ id: [play0.userId, play1.userId] });
  });

  db.Pick.upsert(
    {
      choiceId: wrongChoice.id,
      createdAt: ask.createdAt + 1000,
      playId: play0.id
    },
    {
      choiceId: correctChoice.id,
      createdAt: ask.createdAt + 1500,
      playId: play1.id
    }
  );

  const { origin } = await temporary({ api });
  const hostUrl = `${origin}/api/host/${pin}?lang=en`;
  const kickUrl = `${origin}/api/host/${pin}/kick`;
  const playUrl0 = `${origin}/api/play/${encodeURIComponent(play0.id)}?lang=en`;
  const playUrl1 = `${origin}/api/play/${encodeURIComponent(play1.id)}?lang=en`;

  // Warm both the host snapshot and the playPins cache.
  const beforeHost = /** @type {HostPayload} */ (
    await (await fetch(hostUrl)).json()
  );
  equal(beforeHost.host.Play.length, 2);
  const scoreBefore = beforeHost.host.Play.find(
    ({ id }) => id == play1.id
  )?.score;
  ok(scoreBefore);
  ok(scoreBefore.sum > 0);
  equal((await fetch(playUrl0)).status, 200);
  equal((await fetch(playUrl1)).status, 200);

  // Wrong pin is rejected.
  {
    const response = await postForm(`${origin}/api/host/1/kick`, {
      playId: play0.id
    });
    equal(response.status, 400);
    equal(await response.text(), "Quiz not found by PIN");
  }

  // Unknown play id is rejected.
  {
    const response = await postForm(kickUrl, { playId: "no-such-play" });
    equal(response.status, 400);
    equal(await response.text(), "Quiz not found by PIN");
  }

  // Kick the first player.
  {
    const response = await postForm(kickUrl, { playId: play0.id });
    equal(response.status, 302);
    equal(response.headers.get("location"), `/host/${pin}`);
  }

  // Play row and its picks are gone; the user row is kept.
  equal(db.Play.select({ id: play0.id }).length, 0);
  equal(db.Pick.select({ playId: play0.id }).length, 0);
  equal(db.User.select({ id: play0.userId }).length, 1);

  // The kicked play's GET now returns 404.
  {
    const response = await fetch(playUrl0);
    equal(response.status, 404);
  }

  // The host snapshot no longer lists the kicked player, and the remaining
  // player's score is intact.
  /** @type {HostPayload} */
  const afterHost = /** @type {any} */ (await (await fetch(hostUrl)).json());
  equal(afterHost.host.Play.length, 1);
  const remaining = afterHost.host.Play[0];
  ok(remaining);
  equal(remaining.id, play1.id);
  deepEqual(remaining.score, scoreBefore);
  ok(afterHost.review);
  equal(afterHost.review.players.length, 1);
  deepEqual(afterHost.review.players[0], {
    choiceId: correctChoice.id,
    playId: play1.id,
    status: "correct"
  });

  // The remaining player is unaffected.
  equal((await fetch(playUrl1)).status, 200);
  equal(db.Pick.select({ playId: play1.id }).length, 1);
});

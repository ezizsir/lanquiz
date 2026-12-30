import { deepEqual, equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { temporary } from "../../lib/testing.js";

/**
 * @typedef {{ emoji?: string | undefined, id: string, name?: string | undefined, nick?: string | undefined }} LiveUser
 * @typedef {{ Pick: { choiceId: string }[], id: string, score: { streak: number, sum: number }, user: LiveUser, userId: string }} LivePlay
 * @typedef {{ Choice: { answer: string, id: string }[], expired: boolean, id: string, image?: { alt: string } | undefined, question: string, unanswered: boolean }} LiveQuestion
 * @typedef {{ Ask: { id: string, questionId: string }[], Play: LivePlay[], createdAt?: number, pin: number, question?: LiveQuestion | undefined }} LiveHost
 * @typedef {{ Choice: unknown[], id: string, image: unknown[], priority: number }} QuestionStub
 * @typedef {{ Host?: unknown, Question: QuestionStub[], title: string }} LiveQuiz
 * @typedef {{ host: LiveHost, origin?: string, quiz: LiveQuiz, unasked: { id: string, priority: number }[] }} HostPayload
 * @typedef {HostPayload & { user: LiveUser }} PlayPayload
 */

/**
 * @param {string} url
 * @returns {Promise<any>}
 */
async function getJson(url) {
  const response = await fetch(url);
  equal(response.status, 200);
  return await response.json();
}

/**
 * @param {string} url
 * @param {Record<string, string>} fields
 */
async function postForm(url, fields) {
  return await fetch(url, {
    body: new URLSearchParams(fields).toString(),
    headers: { "content-type": "application/x-www-form-urlencoded" },
    method: "POST",
    redirect: "manual"
  });
}

test("Host and play GET payloads stay small and reflect asks, picks, names and expiry.", async () => {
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

  const [question1, question2] = db.Question.upsert(
    {
      priority: 0,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time: 60e3
    },
    {
      priority: 1,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time: 200
    }
  );
  ok(question1);
  ok(question2);
  after(() => {
    db.Question.delete({ id: [question1.id, question2.id] });
  });

  const choices1 = db.Choice.upsert(
    ...[0, 1, 2, 3].map((priority) => ({
      answer: randomBytes(8).toString("hex"),
      correct: priority == 0 ? 1 : 0,
      priority,
      questionId: question1.id
    }))
  );
  ok(choices1.length == 4);
  const correctChoice = choices1[0];
  const wrongChoice = choices1[1];
  ok(correctChoice);
  ok(wrongChoice);
  const choices2 = db.Choice.upsert(
    ...[0, 1, 2, 3].map((priority) => ({
      answer: randomBytes(8).toString("hex"),
      correct: priority == 0 ? 1 : 0,
      priority,
      questionId: question2.id
    }))
  );
  after(() => {
    db.Choice.delete({
      id: [...choices1, ...choices2].map(({ id }) => id)
    });
  });

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  db.Host.upsert({ createdAt: 0, pin, quizId: quiz.id });
  after(() => {
    db.Host.delete({ pin });
  });

  const [user1, user2] = db.User.upsert(
    {
      createdAt: Date.now(),
      emoji: "😀",
      nick: "player-one-" + randomBytes(3).toString("hex")
    },
    {
      createdAt: Date.now(),
      emoji: "😎",
      nick: "player-two-" + randomBytes(3).toString("hex")
    }
  );
  ok(user1);
  ok(user2);
  after(() => {
    db.User.delete({ id: [user1.id, user2.id] });
  });

  const [play1, play2] = db.Play.upsert(
    { createdAt: Date.now(), hostPin: pin, userId: user1.id },
    { createdAt: Date.now(), hostPin: pin, userId: user2.id }
  );
  ok(play1);
  ok(play2);
  after(() => {
    db.Pick.delete({ playId: [play1.id, play2.id] });
    db.Play.delete({ id: [play1.id, play2.id] });
  });
  after(() => {
    db.Ask.delete({ hostPin: pin });
  });

  const { origin } = await temporary({ api });

  // Before any question is asked: slim payload, stubs instead of full trees.
  /** @type {HostPayload} */
  const hostBefore = await getJson(`${origin}/api/host/${pin}?lang=en`);
  equal(hostBefore.quiz.title, quiz.title);
  equal(hostBefore.quiz.Question.length, 2);
  deepEqual(
    hostBefore.quiz.Question.map(({ priority }) => priority).sort(),
    [0, 1]
  );
  const firstStub = hostBefore.quiz.Question[0];
  ok(firstStub);
  deepEqual(Object.keys(firstStub).sort(), [
    "Choice",
    "id",
    "image",
    "priority"
  ]);
  equal(hostBefore.quiz.Host, undefined);
  deepEqual(firstStub.Choice, []);
  deepEqual(firstStub.image, []);
  equal(hostBefore.unasked.length, 2);
  ok(hostBefore.unasked.every(({ priority }) => Number.isInteger(priority)));
  equal(typeof hostBefore.origin, "string");
  equal(hostBefore.host.question, undefined);
  deepEqual(hostBefore.host.Ask, []);
  equal(hostBefore.host.Play.length, 2);
  for (const play of hostBefore.host.Play) {
    deepEqual(Object.keys(play).sort(), [
      "Pick",
      "id",
      "score",
      "user",
      "userId"
    ]);
    deepEqual(play.Pick, []);
    deepEqual(play.score, { streak: 0, sum: 0 });
    ok(play.user.nick);
    ok(play.user.emoji);
  }

  /** @type {PlayPayload} */
  const playBefore = await getJson(
    `${origin}/api/play/${encodeURIComponent(play1.id)}?lang=en`
  );
  equal(playBefore.user.id, user1.id);
  equal(playBefore.user.nick, user1.nick);
  equal(playBefore.quiz.Question.length, 2);
  equal(playBefore.unasked.length, 2);
  equal(playBefore.host.Play.length, 2);
  const ownBefore = playBefore.host.Play.find(
    ({ userId }) => userId == user1.id
  );
  ok(ownBefore);
  deepEqual(ownBefore.Pick, []);

  // Ask the first question.
  {
    const response = await fetch(`${origin}/api/host/${pin}/ask`, {
      method: "POST",
      redirect: "manual"
    });
    equal(response.status, 302);
    equal(response.headers.get("location"), `/host/${pin}`);
  }
  const ask1 = db.Ask.select({ hostPin: pin })[0];
  ok(ask1);
  equal(ask1.questionId, question1.id);

  /** @type {HostPayload} */
  const hostAsked = await getJson(`${origin}/api/host/${pin}?lang=en`);
  equal(hostAsked.unasked.length, 1);
  equal(hostAsked.quiz.Question.length, 2);
  ok(hostAsked.host.question);
  equal(hostAsked.host.question.id, question1.id);
  equal(hostAsked.host.question.question, question1.question);
  equal(hostAsked.host.question.expired, false);
  equal(hostAsked.host.question.unanswered, true);
  equal(hostAsked.host.question.Choice.length, 4);
  equal(hostAsked.host.Ask.length, 1);
  const askedEntry = hostAsked.host.Ask[0];
  ok(askedEntry);
  equal(askedEntry.id, ask1.id);

  // Player one picks the right choice.
  {
    const response = await postForm(
      `${origin}/api/play/${encodeURIComponent(play1.id)}/pick`,
      { choiceId: correctChoice.id }
    );
    equal(response.status, 302);
    equal(
      response.headers.get("location"),
      `/play/${encodeURIComponent(play1.id)}`
    );
  }
  {
    const response = await postForm(
      `${origin}/api/play/${encodeURIComponent(play1.id)}/pick`,
      { choiceId: wrongChoice.id }
    );
    equal(response.status, 400);
    equal(await response.text(), "Already picked");
  }
  {
    const response = await postForm(
      `${origin}/api/play/${encodeURIComponent(play2.id)}/pick`,
      { choiceId: "not-a-choice" }
    );
    equal(response.status, 400);
    equal(await response.text(), "Answer not found");
  }

  /** @type {PlayPayload} */
  const playPicked = await getJson(
    `${origin}/api/play/${encodeURIComponent(play1.id)}?lang=en`
  );
  ok(playPicked.host.question);
  equal(playPicked.host.question.unanswered, true);
  const ownPicked = playPicked.host.Play.find(
    ({ userId }) => userId == user1.id
  );
  ok(ownPicked);
  equal(ownPicked.Pick.length, 1);
  const ownPick = ownPicked.Pick[0];
  ok(ownPick);
  equal(ownPick.choiceId, correctChoice.id);
  ok(ownPicked.score.sum > 0);
  equal(ownPicked.score.streak, 1);
  const otherPicked = playPicked.host.Play.find(
    ({ userId }) => userId == user2.id
  );
  ok(otherPicked);
  deepEqual(otherPicked.Pick, []);
  deepEqual(otherPicked.score, { streak: 0, sum: 0 });
  const ownScore = ownPicked.score.sum;

  /** @type {HostPayload} */
  const hostPicked = await getJson(`${origin}/api/host/${pin}?lang=en`);
  ok(hostPicked.host.question);
  equal(hostPicked.host.question.unanswered, true);
  const pickedTop = hostPicked.host.Play[0];
  ok(pickedTop);
  equal(pickedTop.id, play1.id);
  equal(pickedTop.score.sum, ownScore);
  deepEqual(pickedTop.Pick, []);

  // Player two picks a wrong choice: everyone answered, so the answer is revealed.
  {
    const response = await postForm(
      `${origin}/api/play/${encodeURIComponent(play2.id)}/pick`,
      { choiceId: wrongChoice.id }
    );
    equal(response.status, 302);
  }
  /** @type {HostPayload} */
  const hostRevealed = await getJson(`${origin}/api/host/${pin}?lang=en`);
  ok(hostRevealed.host.question);
  equal(hostRevealed.host.question.unanswered, false);
  equal(hostRevealed.host.Play.length, 2);
  const revealedTop = hostRevealed.host.Play[0];
  ok(revealedTop);
  equal(revealedTop.id, play1.id);
  equal(revealedTop.score.sum, ownScore);
  /** @type {PlayPayload} */
  const play2Revealed = await getJson(
    `${origin}/api/play/${encodeURIComponent(play2.id)}?lang=en`
  );
  ok(play2Revealed.host.question);
  equal(play2Revealed.host.question.unanswered, false);
  const own2 = play2Revealed.host.Play.find(({ userId }) => userId == user2.id);
  ok(own2);
  equal(own2.Pick.length, 1);
  const own2Pick = own2.Pick[0];
  ok(own2Pick);
  equal(own2Pick.choiceId, wrongChoice.id);
  deepEqual(own2.score, { streak: 0, sum: 0 });

  // Renaming a player is visible on both pages.
  const newNick = "renamed-" + randomBytes(3).toString("hex");
  {
    const response = await postForm(
      `${origin}/api/play/${encodeURIComponent(play2.id)}/user`,
      { nick: newNick }
    );
    equal(response.status, 302);
  }
  /** @type {PlayPayload} */
  const playRenamed = await getJson(
    `${origin}/api/play/${encodeURIComponent(play2.id)}?lang=en`
  );
  equal(playRenamed.user.nick, newNick);
  equal(
    playRenamed.host.Play.find(({ userId }) => userId == user2.id)?.user.nick,
    newNick
  );
  /** @type {HostPayload} */
  const hostRenamed = await getJson(`${origin}/api/host/${pin}?lang=en`);
  equal(
    hostRenamed.host.Play.find(({ userId }) => userId == user2.id)?.user.nick,
    newNick
  );

  // Ask the second (short) question: new question appears, picks reset.
  {
    const response = await fetch(`${origin}/api/host/${pin}/ask`, {
      method: "POST",
      redirect: "manual"
    });
    equal(response.status, 302);
  }
  /** @type {HostPayload} */
  const hostQ2 = await getJson(`${origin}/api/host/${pin}?lang=en`);
  const q2View = hostQ2.host.question;
  ok(q2View);
  equal(q2View.id, question2.id);
  equal(q2View.expired, false);
  equal(q2View.unanswered, true);
  equal(hostQ2.unasked.length, 0);
  equal(hostQ2.quiz.Question.length, 2);
  equal(hostQ2.host.Ask.length, 1);
  const q2Ask = hostQ2.host.Ask[0];
  ok(q2Ask);
  equal(q2Ask.questionId, question2.id);
  /** @type {PlayPayload} */
  const playQ2 = await getJson(
    `${origin}/api/play/${encodeURIComponent(play1.id)}?lang=en`
  );
  ok(playQ2.host.question);
  equal(playQ2.host.question.id, question2.id);
  ok(
    playQ2.host.Play.every(({ Pick }) => {
      return Pick.length == 0;
    })
  );

  // Expiry flips without any DB write after the deadline.
  await sleep(300);
  /** @type {HostPayload} */
  const hostExpired = await getJson(`${origin}/api/host/${pin}?lang=en`);
  ok(hostExpired.host.question);
  equal(hostExpired.host.question.expired, true);
  /** @type {PlayPayload} */
  const playExpired = await getJson(
    `${origin}/api/play/${encodeURIComponent(play1.id)}?lang=en`
  );
  ok(playExpired.host.question);
  equal(playExpired.host.question.expired, true);
});

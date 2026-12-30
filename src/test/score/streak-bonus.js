import { deepEqual, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";

import { db, dbSelect } from "../../lib/db/index.js";

test("Correct answers score close to each other and streak bonus is small.", () => {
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

  const time = 1000;
  const askStart = 1_000_000;
  const Question = db.Question.upsert(
    ...[0, 1, 2, 3, 4].map((priority) => ({
      priority,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time
    }))
  );
  ok(Question.length == 5);
  after(() => {
    db.Question.delete({ id: Question.map(({ id }) => id) });
  });

  const Choice = Question.map((question) => {
    const [choice] = db.Choice.upsert({
      answer: randomBytes(8).toString("hex"),
      correct: 1,
      priority: 0,
      questionId: question.id
    });
    ok(choice);
    return choice;
  });
  after(() => {
    db.Choice.delete({ id: Choice.map(({ id }) => id) });
  });

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select().some((host) => host.pin == pin)) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  const [host] = db.Host.upsert({
    createdAt: 0,
    pin,
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Host.delete({ pin: host.pin });
  });

  const [user] = db.User.upsert({
    createdAt: Date.now(),
    emoji: "🙂",
    nick: randomBytes(8).toString("hex")
  });
  ok(user);
  after(() => {
    db.User.delete({ id: user.id });
  });

  const [play] = db.Play.upsert({
    createdAt: Date.now(),
    hostPin: host.pin,
    userId: user.id
  });
  ok(play);
  after(() => {
    db.Play.delete({ id: play.id });
  });

  const Ask = Question.map((question, index) => {
    const [ask] = db.Ask.upsert({
      createdAt: askStart + index * time,
      hostPin: host.pin,
      questionId: question.id
    });
    ok(ask);
    return ask;
  });
  after(() => {
    db.Ask.delete({ id: Ask.map(({ id }) => id) });
  });

  // First answer is slow but correct, the rest are fast.
  const elapsed = [500, 100, 100, 100, 100];
  const Pick = Ask.map((ask, index) => {
    const choice = Choice[index];
    ok(choice);
    const [pick] = db.Pick.upsert({
      choiceId: choice.id,
      createdAt: ask.createdAt + (elapsed[index] ?? 0),
      playId: play.id
    });
    ok(pick);
    return pick;
  });
  after(() => {
    db.Pick.delete({ id: Pick.map(({ id }) => id) });
  });

  const selectedQuiz = dbSelect().Quiz.find(({ id }) => id == quiz.id);
  ok(selectedQuiz);
  const selectedHost = selectedQuiz.Host.find(
    ({ pin: hostPin }) => hostPin == host.pin
  );
  ok(selectedHost);
  const selectedPlay = selectedHost.Play.find(({ id }) => id == play.id);
  ok(selectedPlay);
  // Half the max (375) for the slow correct pick, 475 for fast ones, and
  // +5% / +10% / +15% for the streak: 475, 498, 522, 546. Total 2416.
  deepEqual(selectedPlay.score, { streak: 5, sum: 2416 });
});

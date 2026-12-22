import { render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { joinPlay } from "../../lib/join.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { PlayIdPage } from "../../routes/play/[id]/page.js";

/** @param {{ container: { querySelectorAll(selectors: string): Iterable<{ textContent: string | null }> } }} page */
function marks(page) {
  return [...page.container.querySelectorAll("title")].map(
    (node) => node.textContent
  );
}

test("Players who picked an answer don't learn if it's correct until everyone has answered or time runs out.", async () => {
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

  // Keep one more question unasked so the quiz isn't over yet.
  const [question2] = db.Question.upsert({
    priority: 1,
    question: randomBytes(8).toString("hex"),
    quizId: quiz.id,
    time: 60e3
  });
  ok(question2);
  after(() => {
    db.Question.delete({ id: question2.id });
  });

  const [choice0, choice1] = db.Choice.upsert(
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
  ok(choice0);
  ok(choice1);
  after(() => {
    db.Choice.delete({ id: [choice0.id, choice1.id] });
  });

  const [host] = db.Host.upsert({
    createdAt: Date.now(),
    pin: randomInt(0, 1e7),
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Host.delete({ pin: host.pin });
  });

  db.Ask.upsert({
    createdAt: Date.now(),
    hostPin: host.pin,
    questionId: question.id
  });

  const [play0, play1] = [
    joinPlay({ host, now: Date.now() }),
    joinPlay({ host, now: Date.now() })
  ];
  after(() => {
    db.Play.delete({ id: [play0.id, play1.id] });
    db.User.delete({ id: [play0.userId, play1.userId] });
  });

  // The first player picks the correct answer.
  db.Pick.upsert({
    choiceId: choice0.id,
    createdAt: Date.now(),
    playId: play0.id
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  const questionText = question.question;

  /** @param {{ id: string }} play */
  async function renderPlay(play) {
    await jsdom(`${origin}/play/${encodeURIComponent(play.id)}`);
    const page = render(
      h(
        Router,
        { i18n, origin },
        h(Route, { component: PlayIdPage, path: "/play/:id" })
      )
    );
    await waitFor(() => page.getByText(questionText));
    return page;
  }

  // Nobody has answered except the first player: no right or wrong yet, but
  // the picked answer stays highlighted.
  const waiting = await renderPlay(play0);
  ok(!marks(waiting).includes("tick"));
  ok(!marks(waiting).includes("cross"));
  const pickedButton = waiting.getByText(choice0.answer).closest("button");
  ok(pickedButton);
  ok(pickedButton.className.includes("ring-4"));
  waiting.getByText(i18n.gettext("Waiting for next question..."));
  waiting.unmount();

  // The second player answers: now everyone has answered, so both can see.
  db.Pick.upsert({
    choiceId: choice1.id,
    createdAt: Date.now(),
    playId: play1.id
  });
  const revealed = await renderPlay(play0);
  ok(marks(revealed).includes("tick"));
  revealed.unmount();
});

test("A player who picked an answer learns if it's correct when time runs out.", async () => {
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
    time: 10e3
  });
  ok(question);
  after(() => {
    db.Question.delete({ id: question.id });
  });

  // Keep one more question unasked so the quiz isn't over yet.
  const [question2] = db.Question.upsert({
    priority: 1,
    question: randomBytes(8).toString("hex"),
    quizId: quiz.id,
    time: 60e3
  });
  ok(question2);
  after(() => {
    db.Question.delete({ id: question2.id });
  });

  const [choice0, choice1] = db.Choice.upsert(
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
  ok(choice0);
  ok(choice1);
  after(() => {
    db.Choice.delete({ id: [choice0.id, choice1.id] });
  });

  const [host] = db.Host.upsert({
    createdAt: Date.now(),
    pin: randomInt(0, 1e7),
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Host.delete({ pin: host.pin });
  });

  // The question was asked long enough ago to have no time left.
  db.Ask.upsert({
    createdAt: Date.now() - 60e3,
    hostPin: host.pin,
    questionId: question.id
  });

  const play = joinPlay({ host, now: Date.now() });
  after(() => {
    db.Play.delete({ id: play.id });
    db.User.delete({ id: play.userId });
  });
  db.Pick.upsert({
    choiceId: choice1.id,
    createdAt: Date.now() - 50e3,
    playId: play.id
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();

  await jsdom(`${origin}/play/${encodeURIComponent(play.id)}`);
  const page = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: PlayIdPage, path: "/play/:id" })
    )
  );
  await waitFor(() => page.getByText(question.question));
  ok(marks(page).includes("tick"));
  ok(marks(page).includes("cross"));
  equal(page.container.querySelectorAll("ol button").length, 2);
});

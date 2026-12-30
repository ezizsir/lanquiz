import { render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { HostPinPage } from "../../routes/host/[pin]/page.js";

test("The host sees the whole leaderboard after a question.", async () => {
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

  const Question = db.Question.upsert(
    {
      priority: 0,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time: 1000
    },
    {
      priority: 1,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time: 1000
    }
  );
  ok(Question.length == 2);
  after(() => {
    db.Question.delete({ id: Question.map(({ id }) => id) });
  });
  const askedQuestion = Question[0];
  ok(askedQuestion);

  const [choice] = db.Choice.upsert({
    answer: randomBytes(8).toString("hex"),
    correct: 1,
    priority: 0,
    questionId: askedQuestion.id
  });
  ok(choice);
  after(() => {
    db.Choice.delete({ id: choice.id });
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

  const [ask] = db.Ask.upsert({
    createdAt: Date.now() - 60_000,
    hostPin: host.pin,
    questionId: askedQuestion.id
  });
  ok(ask);
  after(() => {
    db.Ask.delete({ id: ask.id });
  });

  const nicks = [0, 1, 2, 3].map(
    (index) => `player-${index}-${randomBytes(4).toString("hex")}`
  );
  const User = nicks.map((nick) => {
    const [user] = db.User.upsert({
      createdAt: Date.now(),
      emoji: "🙂",
      nick
    });
    ok(user);
    return user;
  });
  after(() => {
    db.User.delete({ id: User.map(({ id }) => id) });
  });

  User.forEach((user, index) => {
    const [play] = db.Play.upsert({
      createdAt: Date.now(),
      hostPin: host.pin,
      userId: user.id
    });
    ok(play);
    const [pick] = db.Pick.upsert({
      choiceId: choice.id,
      createdAt: ask.createdAt + index * 100,
      playId: play.id
    });
    ok(pick);
    after(() => {
      db.Pick.delete({ id: pick.id });
      db.Play.delete({ id: play.id });
    });
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  await jsdom(`${origin}/host/${encodeURIComponent(host.pin)}`);
  const page = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  const firstNick = nicks[0];
  ok(firstNick);
  await waitFor(() => page.getByText(firstNick));

  // All players are ranked, not only the top 3.
  for (const nick of nicks) {
    page.getByText(nick);
  }
  page.getByText("#4");
});

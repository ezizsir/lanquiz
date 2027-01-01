import { fireEvent, render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { HostPinPage } from "../../routes/host/[pin]/page.js";

test("Finished host results show general, per-player and per-question stats with drill-down.", async () => {
  const base = Date.now();
  const time = 60e3;
  const [quiz] = db.Quiz.upsert({
    createdAt: base,
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);

  const [question0, question1] = db.Question.upsert(
    {
      priority: 0,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time
    },
    {
      priority: 1,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time
    }
  );
  ok(question0);
  ok(question1);

  const [c0, c1, d0, d1] = db.Choice.upsert(
    {
      answer: `a0-${randomBytes(6).toString("hex")}`,
      correct: 1,
      priority: 0,
      questionId: question0.id
    },
    {
      answer: `a1-${randomBytes(6).toString("hex")}`,
      correct: 0,
      priority: 1,
      questionId: question0.id
    },
    {
      answer: `b0-${randomBytes(6).toString("hex")}`,
      correct: 1,
      priority: 0,
      questionId: question1.id
    },
    {
      answer: `b1-${randomBytes(6).toString("hex")}`,
      correct: 0,
      priority: 1,
      questionId: question1.id
    }
  );
  ok(c0);
  ok(c1);
  ok(d0);
  ok(d1);

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  const [host] = db.Host.upsert({ createdAt: base, pin, quizId: quiz.id });
  ok(host);

  const ask0At = base - 120_000;
  const ask1At = base - 60_000;
  const [ask0, ask1] = db.Ask.upsert(
    { createdAt: ask0At, hostPin: pin, questionId: question0.id },
    { createdAt: ask1At, hostPin: pin, questionId: question1.id }
  );
  ok(ask0);
  ok(ask1);
  db.Ask.update({ id: ask1.id, set: { revealedAt: base - 1000 } });

  const suffix = randomBytes(4).toString("hex");
  const nickA = `ace-${suffix}`;
  const nickB = `rookie-${suffix}`;
  const [userA, userB] = db.User.upsert(
    { createdAt: base, emoji: "🦊", nick: nickA },
    { createdAt: base, emoji: "🐯", nick: nickB }
  );
  ok(userA);
  ok(userB);
  const [playA, playB] = db.Play.upsert(
    { createdAt: base, hostPin: pin, userId: userA.id },
    { createdAt: base + 1, hostPin: pin, userId: userB.id }
  );
  ok(playA);
  ok(playB);

  const picks = db.Pick.upsert(
    { choiceId: c0.id, createdAt: ask0At + 1000, playId: playA.id },
    { choiceId: c1.id, createdAt: ask0At + 2000, playId: playB.id },
    { choiceId: d0.id, createdAt: ask1At + 1000, playId: playA.id }
  );
  ok(picks.length == 3);

  after(() => {
    db.Pick.delete({ playId: [playA.id, playB.id] });
    db.Play.delete({ id: [playA.id, playB.id] });
    db.User.delete({ id: [userA.id, userB.id] });
    db.Ask.delete({ hostPin: pin });
    db.Choice.delete({ id: [c0.id, c1.id, d0.id, d1.id] });
    db.Question.delete({ id: [question0.id, question1.id] });
    db.Host.delete({ pin });
    db.Quiz.delete({ id: quiz.id });
  });

  const { origin } = await temporary({ api });
  const payload = /** @type {any} */ (
    await (await fetch(`${origin}/api/host/${pin}?lang=en`)).json()
  );
  ok(payload.stats);
  const expectedAverageScore = String(Math.round(payload.stats.averageScore));

  const i18n = await getI18n();
  await jsdom(`${origin}/host/${encodeURIComponent(host.pin)}`);
  const page = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  await waitFor(() => page.getByText(i18n.gettext("Quiz finished")));

  const dashboard = await waitFor(() => {
    const node = page.container.querySelector(".results-dashboard");
    ok(node);
    return node;
  });

  // General statistic tiles.
  const tile = (/** @type {string} */ label) => {
    const node = [...dashboard.querySelectorAll(".result-stat")].find(
      (element) =>
        element.querySelector(".result-stat-label")?.textContent === label
    );
    ok(node);
    return node.querySelector(".result-stat-value")?.textContent;
  };
  equal(tile(i18n.gettext("Players")), "2");
  equal(tile(i18n.gettext("Questions")), "2");
  equal(tile(i18n.gettext("Answers")), "3");
  equal(tile(i18n.gettext("Correct answers")), "2");
  equal(tile(i18n.gettext("Average accuracy")), "50%");
  equal(tile(i18n.gettext("Average score")), expectedAverageScore);

  // Players table lists both players with ranks and stats.
  const playerRows = [...dashboard.querySelectorAll(".results-player-row")];
  equal(playerRows.length, 2);
  const rowFor = (/** @type {string} */ nick) => {
    const row = playerRows.find((node) => node.textContent?.includes(nick));
    ok(row);
    return row;
  };
  ok(rowFor(nickA).textContent?.includes("#1"));
  ok(rowFor(nickB).textContent?.includes("#2"));

  // Selecting a player shows their per-question breakdown.
  const selectB = rowFor(nickB).querySelector(".results-pick-btn");
  ok(selectB);
  fireEvent.click(selectB);
  const playerDetail = await waitFor(() => {
    const node = dashboard.querySelector(".results-detail");
    ok(node);
    return node;
  });
  ok(playerDetail.textContent?.includes(question0.question));
  ok(playerDetail.textContent?.includes(question1.question));
  ok(playerDetail.textContent?.includes(c1.answer));
  ok(playerDetail.textContent?.includes(i18n.gettext("Wrong")));
  ok(playerDetail.textContent?.includes(i18n.gettext("No answer")));

  // Selecting a question expands its answer distribution and player statuses.
  const questionButtons = [...dashboard.querySelectorAll(".results-q-btn")];
  equal(questionButtons.length, 2);
  const question0Button = questionButtons.find((node) =>
    node.textContent?.includes(question0.question)
  );
  ok(question0Button);
  fireEvent.click(question0Button);
  const questionDetail = await waitFor(() => {
    const node = dashboard.querySelector(".results-q-detail");
    ok(node);
    return node;
  });
  ok(questionDetail.textContent?.includes(c0.answer));
  ok(questionDetail.textContent?.includes(c1.answer));
  ok(questionDetail.textContent?.includes(nickA));
  ok(questionDetail.textContent?.includes(nickB));
  ok(questionDetail.textContent?.includes(i18n.gettext("Correct")));
  ok(questionDetail.textContent?.includes(i18n.gettext("Wrong")));
  const counts = [...questionDetail.querySelectorAll(".review-dist-count")].map(
    (node) => node.textContent
  );
  equal(counts.join(","), "1,1");
});

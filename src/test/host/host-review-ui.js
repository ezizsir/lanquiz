import { render, waitFor } from "@testing-library/preact";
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

test("Host review panel shows correct, wrong and no-answer players and the picked wrong answer.", async () => {
  const base = Date.now();
  const [quiz] = db.Quiz.upsert({
    createdAt: base,
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);

  const [question, unaskedQuestion] = db.Question.upsert(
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
      time: 60e3
    }
  );
  ok(question);
  ok(unaskedQuestion);

  const [correctChoice, wrongChoice] = db.Choice.upsert(
    {
      answer: `right-${randomBytes(8).toString("hex")}`,
      correct: 1,
      priority: 0,
      questionId: question.id
    },
    {
      answer: `wrong-${randomBytes(8).toString("hex")}`,
      correct: 0,
      priority: 1,
      questionId: question.id
    }
  );
  ok(correctChoice);
  ok(wrongChoice);

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  const [host] = db.Host.upsert({ createdAt: base, pin, quizId: quiz.id });
  ok(host);

  const [ask] = db.Ask.upsert({
    createdAt: base - 70_000,
    hostPin: pin,
    questionId: question.id
  });
  ok(ask);

  const suffix = randomBytes(4).toString("hex");
  const nickA = `correct-${suffix}`;
  const nickB = `wrong-${suffix}`;
  const nickC = `none-${suffix}`;
  const users = db.User.upsert(
    { createdAt: base, emoji: "🦊", nick: nickA },
    { createdAt: base, emoji: "🐯", nick: nickB },
    { createdAt: base, emoji: "🐭", nick: nickC }
  );
  ok(users.length == 3);
  const [userA, userB, userC] = users;
  ok(userA);
  ok(userB);
  ok(userC);

  const plays = db.Play.upsert(
    { createdAt: base, hostPin: pin, userId: userA.id },
    { createdAt: base + 1, hostPin: pin, userId: userB.id },
    { createdAt: base + 2, hostPin: pin, userId: userC.id }
  );
  ok(plays.length == 3);
  const [playA, playB, playC] = plays;
  ok(playA);
  ok(playB);
  ok(playC);

  const picks = db.Pick.upsert(
    {
      choiceId: correctChoice.id,
      createdAt: ask.createdAt + 1000,
      playId: playA.id
    },
    {
      choiceId: wrongChoice.id,
      createdAt: ask.createdAt + 2000,
      playId: playB.id
    }
  );
  ok(picks.length == 2);

  after(() => {
    db.Pick.delete({ playId: [playA.id, playB.id, playC.id] });
    db.Play.delete({ id: [playA.id, playB.id, playC.id] });
    db.User.delete({ id: [userA.id, userB.id, userC.id] });
    db.Ask.delete({ id: ask.id });
    db.Choice.delete({ id: [correctChoice.id, wrongChoice.id] });
    db.Question.delete({ id: [question.id, unaskedQuestion.id] });
    db.Host.delete({ pin });
    db.Quiz.delete({ id: quiz.id });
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
  await waitFor(() => page.getByText(question.question));

  // The reveal screen renders the review panel.
  const review = await waitFor(() => {
    const node = page.container.querySelector(".host-review");
    ok(node);
    return node;
  });

  // Summary counts: one player in each status.
  const summary = review.querySelector(".review-summary");
  ok(summary);
  ok(summary.textContent?.includes(`${i18n.gettext("Correct")} 1`));
  ok(summary.textContent?.includes(`${i18n.gettext("Wrong")} 1`));
  ok(summary.textContent?.includes(`${i18n.gettext("No answer")} 1`));

  // Per-player breakdown with the wrong player's picked answer.
  const playerRows = [...review.querySelectorAll(".review-player")];
  equal(playerRows.length, 3);
  const rowFor = (/** @type {string} */ nick) => {
    const row = playerRows.find((node) => node.textContent?.includes(nick));
    ok(row);
    return row;
  };
  ok(rowFor(nickA).textContent?.includes(i18n.gettext("Correct")));
  const wrongRow = rowFor(nickB);
  ok(wrongRow.textContent?.includes(i18n.gettext("Wrong")));
  ok(wrongRow.textContent?.includes(wrongChoice.answer));
  ok(!wrongRow.textContent?.includes(correctChoice.answer));
  ok(rowFor(nickC).textContent?.includes(i18n.gettext("No answer")));

  // Wrong-answer distribution: correct choice and wrong choice with counts.
  const correctRow = review.querySelector(".review-dist-row.is-correct");
  ok(correctRow);
  ok(correctRow.textContent?.includes(correctChoice.answer));
  ok(correctRow.textContent?.includes(i18n.gettext("Correct")));
  equal(correctRow.querySelector(".review-dist-count")?.textContent, "1");
  const wrongDistRow = review.querySelector(".review-dist-row.is-wrong");
  ok(wrongDistRow);
  ok(wrongDistRow.textContent?.includes(wrongChoice.answer));
  equal(wrongDistRow.querySelector(".review-dist-count")?.textContent, "1");
});

import { fireEvent, render, waitFor } from "@testing-library/preact";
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
import { HostPinPage } from "../../routes/host/[pin]/page.js";
import { PlayIdPage } from "../../routes/play/[id]/page.js";

/** @param {{ container: { querySelectorAll(selectors: string): Iterable<{ textContent: string | null }> } }} page */
function marks(page) {
  return [...page.container.querySelectorAll("title")].map(
    (node) => node.textContent
  );
}

test("The host can skip a question before everyone has answered.", async () => {
  const [quiz] = db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);

  const [question, question2] = db.Question.upsert(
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
  ok(question2);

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

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select().some((host) => host.pin == pin)) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  const [host] = db.Host.upsert({
    createdAt: Date.now(),
    pin,
    quizId: quiz.id
  });
  ok(host);

  const [ask] = db.Ask.upsert({
    createdAt: Date.now(),
    hostPin: host.pin,
    questionId: question.id
  });
  ok(ask);

  const [play0, play1] = [
    joinPlay({ host, now: Date.now() }),
    joinPlay({ host, now: Date.now() })
  ];

  // The first player picks the wrong answer; the second player doesn't pick.
  const [pick] = db.Pick.upsert({
    choiceId: choice1.id,
    createdAt: Date.now(),
    playId: play0.id
  });
  ok(pick);

  after(() => {
    db.Pick.delete({ id: pick.id });
    db.Play.delete({ id: [play0.id, play1.id] });
    db.User.delete({ id: [play0.userId, play1.userId] });
    db.Ask.delete({ id: ask.id });
    db.Choice.delete({ id: [choice0.id, choice1.id] });
    db.Question.delete({ id: [question.id, question2.id] });
    db.Host.delete({ pin: host.pin });
    db.Quiz.delete({ id: quiz.id });
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();

  await jsdom(`${origin}/host/${encodeURIComponent(host.pin)}`);
  const hostPage = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  await waitFor(() => hostPage.getByText(question.question));

  // While one student is still unanswered, the host can skip the question.
  const skipText = i18n.gettext("Skip question");
  const skipButton = await waitFor(() => hostPage.getByText(skipText));
  ok(!marks(hostPage).includes("tick"));
  const skipForm = skipButton.closest("form");
  ok(skipForm);
  fireEvent.submit(skipForm);

  await waitFor(() => {
    const [stored] = db.Ask.select({ id: ask.id });
    ok(stored?.revealedAt);
  });

  // The host sees the correct answer and is offered the next question.
  await waitFor(() => hostPage.getByText(i18n.gettext("Next question")));
  ok(marks(hostPage).includes("tick"));
  equal(hostPage.queryByText(skipText), null);
  hostPage.unmount();

  // A player who picked the wrong answer sees both marks right away.
  await jsdom(`${origin}/play/${encodeURIComponent(play0.id)}`);
  const pickedPage = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: PlayIdPage, path: "/play/:id" })
    )
  );
  await waitFor(() => pickedPage.getByText(question.question));
  ok(marks(pickedPage).includes("tick"));
  ok(marks(pickedPage).includes("cross"));
  pickedPage.unmount();

  // A player who didn't answer sees the correct answer and can't pick anymore.
  await jsdom(`${origin}/play/${encodeURIComponent(play1.id)}`);
  const waitingPage = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: PlayIdPage, path: "/play/:id" })
    )
  );
  await waitFor(() => waitingPage.getByText(question.question));
  ok(marks(waitingPage).includes("tick"));
  ok(!marks(waitingPage).includes("cross"));
  const choiceButtons = [
    ...waitingPage.container.querySelectorAll("ol button")
  ];
  equal(choiceButtons.length, 2);
  for (const choiceButton of choiceButtons) {
    ok(choiceButton.className.includes("btn-disabled"));
  }
  waitingPage.unmount();

  // A late pick is rejected and isn't saved.
  const response = await fetch(
    `${origin}/api/play/${encodeURIComponent(play1.id)}/pick`,
    {
      body: new URLSearchParams({ choiceId: choice0.id }),
      headers: { "accept-language": "en" },
      method: "POST"
    }
  );
  equal(response.status, 400);
  equal(await response.text(), i18n.gettext("No time left"));
  equal(db.Pick.select({ playId: play1.id }).length, 0);
});

import { fireEvent, render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { lanOrigin } from "../../lib/lan-url.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { HostPinPage } from "../../routes/host/[pin]/page.js";

/** @param {any} page @param {string} label */
function joinQrs(page, label) {
  return [...page.container.querySelectorAll("svg")].filter(
    (node) => node.getAttribute("aria-label") == label
  );
}

/** @param {string} title */
function makeQuiz(title) {
  return db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title
  })[0];
}

/** @returns {number} */
function uniquePin() {
  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  return pin;
}

test("Lobby shows the big join QR while a quiz question shows the compact corner QR.", async () => {
  const base = Date.now();
  const quiz = makeQuiz(randomBytes(8).toString("hex"));
  ok(quiz);
  const [question0, question1] = db.Question.upsert(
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
  ok(question0);
  ok(question1);
  const [choice0] = db.Choice.upsert({
    answer: randomBytes(8).toString("hex"),
    correct: 1,
    priority: 0,
    questionId: question0.id
  });
  ok(choice0);

  const pin = uniquePin();
  const [host] = db.Host.upsert({ createdAt: base, pin, quizId: quiz.id });
  ok(host);

  const [user] = db.User.upsert({
    createdAt: base,
    emoji: "🦊",
    nick: `lobby-${randomBytes(4).toString("hex")}`
  });
  ok(user);
  const [play] = db.Play.upsert({
    createdAt: base,
    hostPin: pin,
    userId: user.id
  });
  ok(play);

  let askId = "";
  after(() => {
    if (askId) {
      db.Ask.delete({ id: askId });
    }
    db.Pick.delete({ playId: play.id });
    db.Play.delete({ id: play.id });
    db.User.delete({ id: user.id });
    db.Choice.delete({ id: choice0.id });
    db.Question.delete({ id: [question0.id, question1.id] });
    db.Host.delete({ pin });
    db.Quiz.delete({ id: quiz.id });
  });

  const { origin } = await temporary({ api });
  const joinUrl = `${lanOrigin()}/join/${encodeURIComponent(pin)}`;
  const i18n = await getI18n();

  // Lobby: one big QR inside the join block, no compact QR.
  await jsdom(`${origin}/host/${encodeURIComponent(pin)}`);
  const lobbyPage = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  await waitFor(() => lobbyPage.getByText(pin));
  const lobbyQrs = joinQrs(lobbyPage, joinUrl);
  equal(lobbyQrs.length, 1);
  ok(lobbyQrs[0]?.closest(".join-qr"));
  ok(lobbyQrs[0]?.querySelector("path")?.getAttribute("d"));
  lobbyPage.getByText(i18n.gettext("Scan to join"));
  equal(lobbyPage.container.querySelector(".join-mini"), null);
  const link = [...lobbyPage.container.querySelectorAll("a")].find(
    (node) => node.getAttribute("href") == joinUrl
  );
  ok(link);
  lobbyPage.unmount();

  // Active question: compact QR present, big lobby QR absent.
  const [ask] = db.Ask.upsert({
    createdAt: Date.now(),
    hostPin: pin,
    questionId: question0.id
  });
  ok(ask);
  askId = ask.id;

  await jsdom(`${origin}/host/${encodeURIComponent(pin)}`);
  const questionPage = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  await waitFor(() => questionPage.getByText(question0.question));
  const mini = questionPage.container.querySelector(".join-mini");
  ok(mini);
  const miniQrs = joinQrs(questionPage, joinUrl);
  equal(miniQrs.length, 1);
  ok(mini.contains(miniQrs[0] || null));
  ok(mini.textContent?.includes(i18n.gettext("Join")));
  ok(mini.textContent?.includes(String(pin)));
  equal(questionPage.container.querySelector(".join-qr"), null);

  // Roster with a kick form is available during the quiz (open it first).
  const roster = questionPage.container.querySelector(".host-roster");
  ok(roster);
  const rosterSummary = roster.querySelector(".roster-summary");
  ok(rosterSummary);
  fireEvent.click(rosterSummary);
  await waitFor(() => {
    ok(roster.querySelector("form"));
  });
  const kickForm = [...roster.querySelectorAll("form")].find(
    (node) =>
      node.querySelector('input[name="playId"]')?.getAttribute("value") ==
      play.id
  );
  ok(kickForm);
  equal(
    kickForm.getAttribute("action"),
    `/api/host/${encodeURIComponent(pin)}/kick`
  );

  // Reveal the first question (the host skips it): the small QR stays during
  // the quiz.
  const skipButton = await waitFor(() =>
    questionPage.getByText(i18n.gettext("Skip question"))
  );
  const skipForm = skipButton.closest("form");
  ok(skipForm);
  fireEvent.submit(skipForm);
  await waitFor(() => questionPage.getByText(i18n.gettext("Next question")));
  const revealedMini = questionPage.container.querySelector(".join-mini");
  ok(revealedMini);
  equal(joinQrs(questionPage, joinUrl).length, 1);
  equal(questionPage.container.querySelector(".join-qr"), null);
  questionPage.unmount();
});

test("The host kick form posts the player's playId and removes the player.", async () => {
  const base = Date.now();
  const quiz = makeQuiz(randomBytes(8).toString("hex"));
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
  const [choice] = db.Choice.upsert({
    answer: randomBytes(8).toString("hex"),
    correct: 1,
    priority: 0,
    questionId: question.id
  });
  ok(choice);

  const pin = uniquePin();
  const [host] = db.Host.upsert({ createdAt: base, pin, quizId: quiz.id });
  ok(host);
  const [ask] = db.Ask.upsert({
    createdAt: Date.now(),
    hostPin: pin,
    questionId: question.id
  });
  ok(ask);

  const suffix = randomBytes(4).toString("hex");
  const nickA = `kick-me-${suffix}`;
  const nickB = `keep-me-${suffix}`;
  const [userA, userB] = db.User.upsert(
    { createdAt: base, emoji: "🐯", nick: nickA },
    { createdAt: base + 1, emoji: "🐭", nick: nickB }
  );
  ok(userA);
  ok(userB);
  const [playA, playB] = db.Play.upsert(
    { createdAt: base, hostPin: pin, userId: userA.id },
    { createdAt: base + 1, hostPin: pin, userId: userB.id }
  );
  ok(playA);
  ok(playB);

  after(() => {
    db.Pick.delete({ playId: [playA.id, playB.id] });
    db.Play.delete({ id: [playA.id, playB.id] });
    db.User.delete({ id: [userA.id, userB.id] });
    db.Ask.delete({ id: ask.id });
    db.Choice.delete({ id: choice.id });
    db.Question.delete({ id: [question.id, unaskedQuestion.id] });
    db.Host.delete({ pin });
    db.Quiz.delete({ id: quiz.id });
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  await jsdom(`${origin}/host/${encodeURIComponent(pin)}`);
  const page = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  await waitFor(() => page.getByText(question.question));
  const roster = page.container.querySelector(".host-roster");
  ok(roster);
  const rosterSummary = roster.querySelector(".roster-summary");
  ok(rosterSummary);
  fireEvent.click(rosterSummary);
  await waitFor(() => {
    ok(roster.textContent?.includes(nickA));
    ok(roster.textContent?.includes(nickB));
  });

  const kickForm = [...roster.querySelectorAll("form")].find(
    (node) =>
      node.getAttribute("action") ==
        `/api/host/${encodeURIComponent(pin)}/kick` &&
      node.querySelector('input[name="playId"]')?.getAttribute("value") ==
        playA.id
  );
  ok(kickForm);
  ok(kickForm.textContent?.includes(i18n.gettext("Kick")));

  fireEvent.submit(kickForm);
  await waitFor(() => {
    equal(db.Play.select({ id: playA.id }).length, 0);
  });
  await waitFor(() => {
    ok(!roster.textContent?.includes(nickA));
  });

  // The other player is still in the roster.
  ok(roster.textContent?.includes(nickB));
  equal(db.Play.select({ id: playB.id }).length, 1);
  page.unmount();
});

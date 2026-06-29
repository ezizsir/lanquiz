import { fireEvent, render, waitFor } from "@testing-library/preact";
import { deepEqual, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { getI18n } from "../../lib/evikit/i18n.js";
import { Router } from "../../lib/evikit/index.js";
import { jsdom, temporary } from "../../lib/test.js";
import { HomePage } from "../../routes/page.js";
import { PlayIdPage } from "../../routes/play/[id]/page.js";

test("Every user starts with a random emoji and a new editable nickname for each play.", async () => {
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

  const [choice] = db.Choice.upsert({
    answer: randomBytes(8).toString("hex"),
    correct: 0,
    priority: 0,
    questionId: question.id
  });
  ok(choice);
  after(() => {
    db.Choice.delete({ id: choice.id });
  });

  const [host] = db.Host.upsert({
    createdAt: 0,
    pin: randomInt(0, 1000),
    quizId: quiz.id
  });
  ok(host);

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  let play;
  const nick = randomBytes(8).toString("hex");

  // Join the quiz.
  {
    const { setHref } = await jsdom(`${origin}/`);
    const homePage = render(
      h(Router, { i18n, origin }, h(Route, { component: HomePage, path: "/" }))
    );
    const hostPin = await waitFor(() =>
      homePage.getByLabelText(i18n.gettext("Game PIN"))
    );
    Object.assign(hostPin, { value: host.pin });
    {
      const form = hostPin.closest("form");
      ok(form);
      fireEvent.submit(form);
    }
    play = await waitFor(async () => {
      const first = db.Play.select().find(({ hostPin }) => hostPin == host.pin);
      ok(first);
      return first;
    });
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));

    const href = setHref.mock.calls[0]?.arguments[0];
    deepEqual(href, `/play/${encodeURIComponent(play.id)}`);
    await jsdom(`${origin}${href}`);
    const playIdPage = render(
      h(
        Router,
        { i18n, origin },
        h(Route, { component: PlayIdPage, path: "/play/:id" })
      )
    );
    const nickInput = await waitFor(() =>
      playIdPage.getByLabelText(i18n.gettext("Nick"))
    );
    Object.assign(nickInput, { value: nick });
    {
      const form = nickInput.closest("form");
      ok(form);
      fireEvent.submit(form);
    }
    const user = await waitFor(async () => {
      const first = db.User.select().find((user) => user.nick == nick);
      ok(first);
      return first;
    });
    ok(user.emoji);
    playIdPage.getByText(user.emoji);
  }

  // Reload the page.
  {
    await jsdom(`${origin}/play/${encodeURIComponent(play.id)}`);
    const playIdPage = render(
      h(
        Router,
        { i18n, origin },
        h(Route, { component: PlayIdPage, path: "/play/:id" })
      )
    );
    const nickInput = /** @type {HTMLInputElement} */ (
      /** @type {any} */ (
        await waitFor(() => playIdPage.getByLabelText(i18n.gettext("Nick")))
      )
    );
    deepEqual(nickInput.value, nick);
  }
});

import { fireEvent, render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { deepEqual, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { jsdom, logClasses, temporary } from "../../lib/testing.js";
import { HostPinPage } from "../../routes/host/[pin]/page.js";
import { HomePage } from "../../routes/page.js";
import { PlayIdPage } from "../../routes/play/[id]/page.js";

test("If player closes tab, they can continue to play by entering the same PIN without losing progress.", async () => {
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
    const form = hostPin.closest("form");
    ok(form);
    fireEvent.submit(form);
    play = await waitFor(async () => {
      const first = db.Play.select().find(({ hostPin }) => hostPin == host.pin);
      ok(first);
      return first;
    });
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));
    await logClasses(homePage);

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
    await waitFor(() =>
      playIdPage.getByText(i18n.gettext("Waiting for question..."))
    );
    await logClasses(playIdPage);
  }

  // Ask a question.
  {
    await jsdom(`${origin}/host/${encodeURIComponent(host.pin)}`);
    const hostPinPage = render(
      h(
        Router,
        { i18n, origin },
        h(Route, { component: HostPinPage, path: "/host/:pin" })
      )
    );
    const submit = await waitFor(() =>
      hostPinPage.getByText(i18n.gettext("Start quiz"))
    );
    const form = submit.closest("form");
    ok(form);
    fireEvent.submit(form);
    await waitFor(async () => {
      const first = db.Ask.select().find((ask) => ask.hostPin == host.pin);
      ok(first);
      return first;
    });
    await logClasses(hostPinPage);
  }

  // Re-join the quiz.
  {
    const { setHref } = await jsdom(`${origin}/`);
    const homePage = render(
      h(Router, { i18n, origin }, h(Route, { component: HomePage, path: "/" }))
    );
    const hostPin = await waitFor(() =>
      homePage.getByLabelText(i18n.gettext("Game PIN"))
    );
    Object.assign(hostPin, { value: host.pin });
    const form = hostPin.closest("form");
    ok(form);
    fireEvent.submit(form);
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));
    await logClasses(homePage);

    const href = setHref.mock.calls[0]?.arguments[0];
    deepEqual(href, `/play/${encodeURIComponent(play.id)}`); // Same play.
    await jsdom(`${origin}${href}`);
    const playIdPage = render(
      h(
        Router,
        { i18n, origin },
        h(Route, { component: PlayIdPage, path: "/play/:id" })
      )
    );
    await waitFor(() => playIdPage.getByText(question.question));
    await logClasses(playIdPage);
  }
});

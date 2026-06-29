import { fireEvent, render, waitFor } from "@testing-library/preact";
import { ok } from "node:assert";
import { deepEqual, equal } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { getI18n } from "../../lib/evikit/i18n.js";
import { Router } from "../../lib/evikit/index.js";
import { jsdom, temporary } from "../../lib/test.js";
import { DetailsSlugIdPage } from "../../routes/details/[slug]/[id]/page.js";
import { HostPinPage } from "../../routes/host/[pin]/page.js";
import { HomePage } from "../../routes/page.js";
import { PlayIdPage } from "../../routes/play/[id]/page.js";

test("The host selects a quiz and starts it by generating a PIN. Users join by entering the PIN to play.", async () => {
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

  const [choice0, choice1] = db.Choice.upsert(
    {
      answer: randomBytes(8).toString("hex"),
      correct: 0,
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

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  let host;

  // Start a quiz.
  {
    const { setHref } = await jsdom(
      `${origin}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
    );
    const detailsSlugId = render(
      h(
        Router,
        { i18n },
        h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" })
      )
    );
    const submit = await waitFor(() =>
      detailsSlugId.getByText(i18n.gettext("Host quiz"))
    );
    const form = submit.closest("form");
    ok(form);
    fireEvent.submit(form);
    host = await waitFor(async () => {
      const first = db.Host.select().find(({ quizId }) => quizId == quiz.id);
      ok(first);
      return first;
    });
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));

    const href = setHref.mock.calls[0]?.arguments[0];
    ok(href);
    await jsdom(`${origin}${href}`);
    const hostPinPage = render(
      h(
        Router,
        { i18n, origin },
        h(Route, { component: HostPinPage, path: "/host/:pin" })
      )
    );
    await waitFor(() =>
      hostPinPage.getByText(i18n.gettext("Game PIN") + ": " + host.pin)
    );
  }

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
    const play = await waitFor(async () => {
      const first = db.Play.select().find(({ hostPin }) => hostPin == host.pin);
      ok(first);
      return first;
    });
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));

    const href = setHref.mock.calls[0]?.arguments[0];
    equal(href, `/play/${encodeURIComponent(play.id)}`);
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
  }
});

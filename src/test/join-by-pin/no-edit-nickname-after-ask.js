import { fireEvent, render, waitFor } from "@testing-library/preact";
import { deepEqual, ok, throws } from "node:assert/strict";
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

test("Players can edit nicknames until the first question is asked.", async () => {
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
    createdAt: Date.now(),
    pin: randomInt(0, 1000),
    quizId: quiz.id
  });
  ok(host);

  const [ask] = db.Ask.upsert({
    createdAt: Date.now(),
    hostPin: host.pin,
    questionId: question.id
  });
  ok(ask);

  const { origin } = await temporary({ api });
  const i18n = await getI18n();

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
  const play = await waitFor(async () => {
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
  await waitFor(() => playIdPage.getByText(question.question));
  throws(() => playIdPage.getByLabelText(i18n.gettext("Nick")));
});

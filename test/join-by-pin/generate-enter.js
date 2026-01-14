import { fireEvent, render, waitFor } from "@testing-library/preact";
import { eq, inArray } from "drizzle-orm";
import { ok } from "node:assert";
import { deepEqual, equal } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../src/api.js";
import { db } from "../../src/lib/db/index.js";
import {
  ChoiceTable,
  HostTable,
  PlayTable,
  QuestionTable,
  QuizTable
} from "../../src/lib/db/schema.js";
import { Router } from "../../src/lib/evikit/index.js";
import { getIntl } from "../../src/lib/evikit/intl.js";
import { jsdom, temporary } from "../../src/lib/test.js";
import { HomePage } from "../../src/routes/+page.js";
import { DetailsSlugIdPage } from "../../src/routes/details/[slug]/[id]/+page.js";
import { HostPinPage } from "../../src/routes/host/[pin]/+page.js";
import { PlayIdPage } from "../../src/routes/play/[id]/+page.js";

test("The host selects a quiz and starts it by generating a PIN. Users join by entering the PIN to play.", async () => {
  const [quiz] = await db
    .insert(QuizTable)
    .values({
      createdAt: Date.now(),
      creatorUsername: randomBytes(8).toString("hex"),
      description: randomBytes(8).toString("hex"),
      slug: randomBytes(8).toString("hex"),
      title: randomBytes(8).toString("hex")
    })
    .returning();
  ok(quiz);
  after(async () => {
    await db.delete(QuizTable).where(eq(QuizTable.id, quiz.id));
  });

  const [question] = await db
    .insert(QuestionTable)
    .values({
      priority: 0,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time: 60e3
    })
    .returning();
  ok(question);
  after(async () => {
    await db.delete(QuestionTable).where(eq(QuestionTable.id, question.id));
  });

  const [choice0, choice1] = await db
    .insert(ChoiceTable)
    .values([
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
    ])
    .returning();
  ok(choice0);
  ok(choice1);
  after(async () => {
    await db
      .delete(ChoiceTable)
      .where(inArray(ChoiceTable.id, [choice0.id, choice1.id]));
  });

  const { origin } = await temporary({ api });
  const intl = await getIntl();
  let host;

  // Start a quiz.
  {
    const { setHref } = jsdom(
      `${origin}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
    );
    const detailsSlugId = render(
      h(
        Router,
        { intl, origin },
        h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" })
      )
    );
    const submit = await waitFor(() =>
      detailsSlugId.getByText(intl.formatMessage({ id: "Host quiz" }))
    );
    const form = submit.closest("form");
    ok(form);
    fireEvent.submit(form);
    host = await waitFor(async () => {
      const first = await db.query.HostTable.findFirst({
        where: eq(HostTable.quizId, quiz.id)
      });
      ok(first);
      return first;
    });
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));

    const href = setHref.mock.calls[0]?.arguments[0];
    ok(href);
    jsdom(`${origin}${href}`);
    const hostPinPage = render(
      h(
        Router,
        { intl, origin },
        h(Route, { component: HostPinPage, path: "/host/:pin" })
      )
    );
    await waitFor(() =>
      hostPinPage.getByText(
        intl
          .formatMessage({ id: "Game PIN: {value}" }, { value: host.pin })
          .toString()
      )
    );
  }

  // Join the quiz.
  {
    const { setHref } = jsdom(`${origin}/`);
    const homePage = render(
      h(Router, { intl, origin }, h(Route, { component: HomePage, path: "/" }))
    );
    const hostPin = await waitFor(() =>
      homePage.getByLabelText(
        intl.formatMessage({ id: "Game PIN: {value}" }, { value: "" }).trim()
      )
    );
    Object.assign(hostPin, { value: host.pin });
    const form = hostPin.closest("form");
    ok(form);
    fireEvent.submit(form);
    const play = await waitFor(async () => {
      const first = await db.query.PlayTable.findFirst({
        where: eq(PlayTable.hostPin, host.pin)
      });
      ok(first);
      return first;
    });
    await waitFor(() => deepEqual(setHref.mock.calls.length, 1));

    const href = setHref.mock.calls[0]?.arguments[0];
    equal(href, `/play/${encodeURIComponent(play.id)}`);
    jsdom(`${origin}${href}`);
    const playIdPage = render(
      h(
        Router,
        { intl, origin },
        h(Route, { component: PlayIdPage, path: "/play/:id" })
      )
    );
    await waitFor(() =>
      playIdPage.getByText(
        intl.formatMessage({ id: "Waiting for question..." })
      )
    );
  }
});

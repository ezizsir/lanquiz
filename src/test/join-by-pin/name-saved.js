import { fireEvent, render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { HomePage } from "../../routes/page.js";
import { PlayIdPage } from "../../routes/play/[id]/page.js";

/** @param {{ i18n: Awaited<ReturnType<typeof getI18n>>, origin: string, pin: number }} props */
async function joinThroughHome({ i18n, origin, pin }) {
  const { setHref } = await jsdom(`${origin}/`);
  const homePage = render(
    h(Router, { i18n, origin }, h(Route, { component: HomePage, path: "/" }))
  );
  const hostPin = await waitFor(() =>
    homePage.getByLabelText(i18n.gettext("Game PIN"))
  );
  Object.assign(hostPin, { value: pin });
  {
    const form = hostPin.closest("form");
    ok(form);
    fireEvent.submit(form);
  }
  const play = await waitFor(async () => {
    const first = db.Play.select().find(({ hostPin }) => hostPin == pin);
    ok(first);
    return first;
  });
  await waitFor(() => deepEqual(setHref.mock.calls.length, 1));
  const href = setHref.mock.calls[0]?.arguments[0];
  deepEqual(href, `/play/${encodeURIComponent(play.id)}`);
  homePage.unmount();
  return play;
}

/** @param {{ i18n: Awaited<ReturnType<typeof getI18n>>, origin: string, play: { id: string } }} props */
async function renderPlay({ i18n, origin, play }) {
  await jsdom(`${origin}/play/${encodeURIComponent(play.id)}`);
  return render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: PlayIdPage, path: "/play/:id" })
    )
  );
}

test("Saving a nick shows a 'Name saved' confirmation that dismisses and repeats on update.", async () => {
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
    pin: randomInt(0, 1e7),
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Host.delete({ pin: host.pin });
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  /** @type {{ id: string, userId: string } | undefined} */
  let play;
  after(() => {
    if (play) {
      db.Pick.delete({ playId: play.id });
      db.Play.delete({ id: play.id });
      db.User.delete({ id: play.userId });
    }
  });

  play = await joinThroughHome({ i18n, origin, pin: host.pin });
  const page = await renderPlay({ i18n, origin, play });
  equal(page.queryByText(i18n.gettext("Name saved")), null);

  const nick = randomBytes(8).toString("hex");
  const nickInput = await waitFor(() =>
    page.getByLabelText(i18n.gettext("Nick"))
  );
  Object.assign(nickInput, { value: nick });
  {
    const form = nickInput.closest("form");
    ok(form);
    fireEvent.submit(form);
  }

  const toast = await waitFor(() => page.getByRole("status"));
  equal(toast.getAttribute("aria-live"), "polite");
  ok(toast.textContent?.includes(i18n.gettext("Name saved")));
  page.getByText(i18n.gettext("Name saved"));
  await waitFor(() => {
    const user = db.User.select().find(({ id }) => id == play.userId);
    equal(user?.nick, nick);
  });

  // The confirmation dismisses itself and is removed from the DOM.
  await waitFor(() => equal(page.queryByRole("status"), null), {
    timeout: 4000
  });
  throws(() => page.getByText(i18n.gettext("Name saved")));

  // Updating the nick shows the confirmation again.
  const updatedNick = randomBytes(8).toString("hex");
  const nickInputAgain = page.getByLabelText(i18n.gettext("Nick"));
  Object.assign(nickInputAgain, { value: updatedNick });
  {
    const form = nickInputAgain.closest("form");
    ok(form);
    fireEvent.submit(form);
  }

  const toastAgain = await waitFor(() => page.getByRole("status"));
  ok(toastAgain.textContent?.includes(i18n.gettext("Name saved")));
  await waitFor(() => {
    const user = db.User.select().find(({ id }) => id == play.userId);
    equal(user?.nick, updatedNick);
  });
});

test("Saving a real name after the quiz finishes shows a 'Name saved' confirmation.", async () => {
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
    time: 1e3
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
    pin: randomInt(0, 1e7),
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Ask.delete({ hostPin: host.pin });
    db.Host.delete({ pin: host.pin });
  });

  // The only question was asked long ago, so the quiz is finished.
  db.Ask.upsert({
    createdAt: Date.now() - 60e3,
    hostPin: host.pin,
    questionId: question.id
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  /** @type {{ id: string, userId: string } | undefined} */
  let play;
  after(() => {
    if (play) {
      db.Pick.delete({ playId: play.id });
      db.Play.delete({ id: play.id });
      db.User.delete({ id: play.userId });
    }
  });

  play = await joinThroughHome({ i18n, origin, pin: host.pin });
  const page = await renderPlay({ i18n, origin, play });
  const nameInput = await waitFor(() =>
    page.getByLabelText(i18n.gettext("Real name"))
  );
  equal(page.queryByText(i18n.gettext("Name saved")), null);

  const name = randomBytes(8).toString("hex");
  Object.assign(nameInput, { value: name });
  {
    const form = nameInput.closest("form");
    ok(form);
    fireEvent.submit(form);
  }

  const toast = await waitFor(() => page.getByRole("status"));
  equal(toast.getAttribute("aria-live"), "polite");
  ok(toast.textContent?.includes(i18n.gettext("Name saved")));
  page.getByText(i18n.gettext("Name saved"));
  await waitFor(() => {
    const user = db.User.select().find(({ id }) => id == play.userId);
    equal(user?.name, name);
  });
});

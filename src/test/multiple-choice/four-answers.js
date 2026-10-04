import { render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { deepStrictEqual } from "node:assert";
import { ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, test } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { jsdom, logClasses, temporary } from "../../lib/testing.js";
import { DetailsSlugIdPage } from "../../routes/details/[slug]/[id]/page.js";
import { HomePage } from "../../routes/page.js";

test("A quiz can have multiple-choice questions with up to four answers, multiple can be correct.", async () => {
  const [quiz] = db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);

  const [question] = db.Question.upsert({
    priority: 0,
    question: randomBytes(8).toString("hex"),
    quizId: quiz.id,
    time: 60e3
  });
  ok(question);

  const [choice0, choice1, choice2, choice3] = db.Choice.upsert(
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
    },
    {
      answer: randomBytes(8).toString("hex"),
      correct: 1,
      priority: 2,
      questionId: question.id
    },
    {
      answer: randomBytes(8).toString("hex"),
      correct: 0,
      priority: 3,
      questionId: question.id
    }
  );
  ok(choice0);
  ok(choice1);
  ok(choice2);
  ok(choice3);

  after(() => {
    db.Question.delete({ id: question.id });
    db.Quiz.delete({ id: quiz.id });
    db.Choice.delete({ id: [choice0.id, choice1.id, choice2.id, choice3.id] });
  });

  const { origin } = await temporary({ api });

  await jsdom(`${origin}/`);
  const home = render(
    h(
      Router,
      { i18n: await getI18n() },
      h(Route, { component: HomePage, path: "/" })
    )
  );
  await waitFor(() => home.getByText(quiz.title));
  await logClasses(home);

  const { alert } = await jsdom(
    `${origin}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
  );
  const details = render(
    h(
      Router,
      { i18n: await getI18n(), origin },
      h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" })
    )
  );
  await waitFor(() => details.getByText(choice0.answer));
  details.getByText(choice0.answer).click();
  deepStrictEqual(alert.mock.calls.pop()?.arguments, ["✅"]);
  details.getByText(choice1.answer).click();
  deepStrictEqual(alert.mock.calls.pop()?.arguments, ["❌"]);
  details.getByText(choice2.answer).click();
  deepStrictEqual(alert.mock.calls.pop()?.arguments, ["✅"]);
  details.getByText(choice3.answer).click();
  deepStrictEqual(alert.mock.calls.pop()?.arguments, ["❌"]);
  await logClasses(details);
});

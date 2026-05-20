import { render, waitFor } from "@testing-library/preact";
import { ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, test } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { getI18n } from "../../lib/evikit/i18n.js";
import { Router } from "../../lib/evikit/index.js";
import { jsdom, temporary } from "../../lib/test.js";
import { DetailsSlugIdPage } from "../../routes/details/[slug]/[id]/page.js";

test("The host can edit quiz answers.", async () => {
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
  const i18n = await getI18n();
  jsdom(
    `${origin}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
  );
  const details = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" })
    )
  );

  await waitFor(() => details.getAllByText(i18n.gettext("Edit")).length);
  const edit = details.getAllByText(i18n.gettext("Edit"));
  edit.shift(); // Skip quiz title edit button, keep question edit buttons.
  ok(edit.length == [question].length);
  edit[0].click();

  await waitFor(() => details.getAllByRole("textbox").length);
  const inputs = details.getAllByRole("textbox");
  inputs.shift(); // Skip question title input, keep choice inputs.
  inputs[0].value = "foobar";
  inputs[1].value = "foobaz";
  inputs[2].value = "bazqux";
  inputs[3].value = "abcdef";
  details.getByText(i18n.gettext("Save")).click();
  await waitFor(() => details.getByText(question.question));
  await waitFor(() => details.getByText("foobar"));
  await waitFor(() => details.getByText("foobaz"));
  await waitFor(() => details.getByText("bazqux"));
  await waitFor(() => details.getByText("abcdef"));
});

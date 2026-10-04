import { render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, test } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { jsdom, logClasses, temporary } from "../../lib/testing.js";
import { DetailsSlugIdPage } from "../../routes/details/[slug]/[id]/page.js";

test("The host can edit quiz titles, descriptions, questions, times and answers", async () => {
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
  await jsdom(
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
  ok(edit.length == ["quiz", "question"].length);
  ok(edit[0]);
  ok(edit[1]);
  await logClasses(details);

  /**
   * @param {HTMLElement} element
   * @param {string} value
   */
  const value = (element, value) => {
    /** @type {HTMLInputElement} */ (element).value = value;
  };

  edit[0].click();
  {
    await waitFor(() => details.getAllByRole("textbox").length);
    await logClasses(details);
    value(details.getByLabelText(i18n.gettext("Title")), "title");
    value(details.getByLabelText(i18n.gettext("Description")), "description");
    details.getByText(i18n.gettext("Save")).click();
  }
  {
    await waitFor(() => details.getByText("title"));
    details.getByText("description");
  }

  edit[1].click();
  {
    await waitFor(() => details.getAllByRole("textbox").length);
    details.getByLabelText(i18n.ngettext("%1 min", "%1 min", 2, 2)).click();
    value(details.getByLabelText(i18n.gettext("Question %1", 1)), "question");
    value(details.getByPlaceholderText(i18n.gettext("Answer %1", 1)), "foobar");
    value(details.getByPlaceholderText(i18n.gettext("Answer %1", 2)), "abcdef");
    value(details.getByPlaceholderText(i18n.gettext("Answer %1", 3)), "qwerty");
    value(details.getByPlaceholderText(i18n.gettext("Answer %1", 4)), ":)");
    await logClasses(details);
    details.getByText(i18n.gettext("Save")).click();
  }
  {
    await waitFor(() => details.getByText("question"));
    details.getByText("foobar");
    details.getByText("abcdef");
    details.getByText("qwerty");
    details.getByText(":)");
    details.getByText(i18n.ngettext("%1 s", "%1 s", 120, 120));
    await logClasses(details);
  }
});

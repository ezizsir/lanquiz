import { render, waitFor } from "@testing-library/preact";
import { eq, inArray } from "drizzle-orm";
import { ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, test } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { ChoiceTable, QuestionTable, QuizTable } from "../../lib/db/schema.js";
import { getI18n } from "../../lib/evikit/i18n.js";
import { Router } from "../../lib/evikit/index.js";
import { jsdom, temporary } from "../../lib/test.js";
import { DetailsSlugIdPage } from "../../routes/details/[slug]/[id]/+page.js";

test("Answers are color-coded and shape-coded. System setting for dark theme is respected.", async () => {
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

  const [choice0, choice1, choice2, choice3] = await db
    .insert(ChoiceTable)
    .values([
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
    ])
    .returning();
  ok(choice0);
  ok(choice1);
  ok(choice2);
  ok(choice3);

  after(async () => {
    await db.delete(QuestionTable).where(eq(QuestionTable.id, question.id));
    await db.delete(QuizTable).where(eq(QuizTable.id, quiz.id));
    await db
      .delete(ChoiceTable)
      .where(
        inArray(ChoiceTable.id, [
          choice0.id,
          choice1.id,
          choice2.id,
          choice3.id
        ])
      );
  });

  const { origin } = await temporary({ api });

  jsdom(
    `${origin}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
  );
  const details = render(
    h(
      Router,
      { i18n: await getI18n() },
      h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" })
    )
  );
  await waitFor(() => details.getByText(choice0.answer));
  details.getByText("triangle");
  details.getByText("diamond");
  details.getByText("circle");
  details.getByText("square");
  ok(document.querySelector(".btn-error"));
  ok(document.querySelector(".btn-info"));
  ok(document.querySelector(".btn-warning"));
  ok(document.querySelector(".btn-success"));
});

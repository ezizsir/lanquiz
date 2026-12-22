import { equal, ok } from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { unlink } from "node:fs/promises";
import { createServer } from "node:http";
import { after, test } from "node:test";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { temporary } from "../../lib/testing.js";

const picture = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

const quizIds = /** @type {string[]} */ ([]);
const imageIds = /** @type {string[]} */ ([]);

const imageServer = createServer((request, response) => {
  if (request.url == "/pic.png") {
    response.setHeader("content-type", "image/png");
    response.end(picture);
  } else {
    response.statusCode = 404;
    response.end("not found");
  }
});

test("Quiz files from AI assistants import questions, choices, times and images", async () => {
  await new Promise((resolve) => {
    imageServer.listen(0, () => resolve(undefined));
  });
  const address = imageServer.address();
  ok(address && typeof address != "string");
  const base = `http://127.0.0.1:${address.port}`;

  after(async () => {
    await new Promise((resolve) => imageServer.close(resolve));
    for (const id of quizIds) {
      for (const { id: questionId } of db.Question.select({ quizId: id })) {
        db.Choice.delete({ questionId });
      }
      db.Question.delete({ quizId: id });
      db.Quiz.delete({ id });
    }
    for (const id of imageIds) {
      const [image] = db.Image.select({ id });
      if (!image) {
        continue;
      }
      db.Image.delete({ id });
      if (
        !db.Image.select().some(
          (candidate) => candidate.storageId == image.storageId
        )
      ) {
        await unlink(`storage/${image.storageId}`).catch(() => undefined);
      }
    }
  });

  const hex = randomBytes(8).toString("hex");
  const title = `Quiz ${hex}`;
  const slug = `quiz-${hex}`;
  const quizFile = {
    author: "teacher",
    description: "A quiz file test",
    questions: [
      {
        choices: [
          { answer: "Right", correct: true },
          { answer: "Wrong", correct: false }
        ],
        question: "<b>Bold</b> <script>bad()</script>",
        time: 20
      },
      {
        choices: [{ answer: "A", correct: true }],
        image: `${base}/pic.png`,
        imageAlt: "A pixel",
        question: "Question with a picture",
        time: 60
      },
      {
        image: `${base}/missing.png`,
        question: "Slide with a missing picture",
        time: 10
      },
      {
        image: `${base}/pic.png`,
        question: "Slide sharing the same picture"
      }
    ],
    title
  };

  const { origin } = await temporary({ api });
  const form = new FormData();
  form.append("file", new File([JSON.stringify(quizFile)], "quiz.json"));
  const response = await fetch(`${origin}/api/import/json`, {
    body: form,
    headers: { "accept-language": "en" },
    method: "POST",
    redirect: "manual"
  });
  equal(response.status, 302);
  const location = response.headers.get("location") || "";
  ok(location.startsWith(`/details/${slug}/`), location);
  const quizId = decodeURIComponent(location.split("/").at(-1) || "");
  quizIds.push(quizId);

  const [quiz] = db.Quiz.select({ id: quizId });
  ok(quiz);
  equal(quiz.title, title);
  equal(quiz.description, "A quiz file test");
  equal(quiz.creatorUsername, "@teacher@localhost");

  const questions = db.Question.select({ quizId }).sort(
    (a, b) => a.priority - b.priority
  );
  equal(questions.length, 4);
  equal(questions[0]?.question.trim(), "<b>Bold</b>");
  equal(questions[0]?.time, 20e3);
  equal(questions[1]?.imageId, `${base}/pic.png`);
  equal(questions[1]?.time, 60e3);
  equal(questions[2]?.imageId, undefined);
  equal(questions[2]?.time, 10e3);
  equal(questions[3]?.imageId, `${base}/pic.png`);
  equal(questions[3]?.time, 20e3);

  const choices = questions[0]
    ? db.Choice.select({ questionId: questions[0].id }).sort(
        (a, b) => a.priority - b.priority
      )
    : [];
  equal(choices.length, 2);
  equal(choices[0]?.answer, "Right");
  equal(choices[0]?.correct, 1);
  equal(choices[1]?.answer, "Wrong");
  equal(choices[1]?.correct, 0);
  equal(
    questions[2]
      ? db.Choice.select({ questionId: questions[2].id }).length
      : -1,
    0
  );

  const imageUrl = `${base}/pic.png`;
  imageIds.push(imageUrl);
  const [image] = db.Image.select({ id: imageUrl });
  ok(image);
  equal(image.alt, "A pixel");
  equal(image.width, 1);
  equal(image.height, 1);
  equal(
    image.storageId,
    `${createHash("sha256").update(picture).digest("hex")}.png`
  );
  ok(existsSync(`storage/${image.storageId}`));

  // Pasted JSON wrapped in a Markdown code fence, with defaults applied.
  const fencedHex = randomBytes(8).toString("hex");
  const fenced = await fetch(`${origin}/api/import/json`, {
    body: new URLSearchParams({
      json: [
        "```json",
        JSON.stringify({
          questions: [{ question: "Default time and author" }],
          title: `Fenced ${fencedHex}`
        }),
        "```"
      ].join("\n")
    }),
    headers: { "accept-language": "en" },
    method: "POST",
    redirect: "manual"
  });
  equal(fenced.status, 302);
  const fencedSlug = `fenced-${fencedHex}`;
  const fencedQuiz = db.Quiz.select().find(
    (candidate) => candidate.slug == fencedSlug
  );
  ok(fencedQuiz);
  quizIds.push(fencedQuiz.id);
  equal(fencedQuiz.creatorUsername, "@ai@localhost");
  const fencedQuestions = db.Question.select({ quizId: fencedQuiz.id });
  equal(fencedQuestions.length, 1);
  equal(fencedQuestions[0]?.time, 20e3);

  // Bad input is rejected without creating anything.
  const invalid = await fetch(`${origin}/api/import/json`, {
    body: new URLSearchParams({ json: "{ not json" }),
    headers: { "accept-language": "en" },
    method: "POST",
    redirect: "manual"
  });
  equal(invalid.status, 400);
  equal(await invalid.text(), "Unsupported quiz file");

  const empty = await fetch(`${origin}/api/import/json`, {
    body: new URLSearchParams({}),
    headers: { "accept-language": "en" },
    method: "POST",
    redirect: "manual"
  });
  equal(empty.status, 400);
  equal(await empty.text(), "Please choose a quiz file");

  const wrongShape = await fetch(`${origin}/api/import/json`, {
    body: new URLSearchParams({
      json: JSON.stringify({ questions: [], title: "" })
    }),
    headers: { "accept-language": "en" },
    method: "POST",
    redirect: "manual"
  });
  equal(wrongShape.status, 400);
  equal(await wrongShape.text(), "Unsupported quiz file");
});

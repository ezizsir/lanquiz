import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";
import { ok } from "node:assert/strict";
import sanitizeHtml from "sanitize-html";
import Slug from "slug";
import {
  array,
  boolean,
  maxLength,
  minLength,
  object,
  optional,
  parse,
  picklist,
  pipe,
  string,
  trim
} from "valibot";

import { db, dbSelect } from "../../../../lib/db/index.js";
import { downloadImage } from "../../../../lib/image.js";
import { ImportJsonPost } from "./types.js";

const allowedTags = ["b", "i"];

/** @type {Record<string, sanitizeHtml.AllowedAttribute[]>} */
const allowedAttributes = {};

const Choice = object({
  answer: pipe(string(), trim(), minLength(1)),
  correct: optional(boolean(), false)
});

const Question = object({
  choices: optional(pipe(array(Choice), maxLength(4)), []),
  image: optional(string()),
  imageAlt: optional(string()),
  question: pipe(string(), trim(), minLength(1)),
  time: optional(picklist([10, 20, 60, 120]), 20)
});

const QuizFile = object({
  author: optional(string(), "ai"),
  description: optional(string(), ""),
  questions: pipe(array(Question), minLength(1), maxLength(50)),
  title: pipe(string(), trim(), minLength(1), maxLength(120))
});

export const ImportJsonServer = {
  post: endpoint(ImportJsonPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const raw = input.file ? await input.file.text() : input.json || "";
    const cleaned = raw
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    if (!cleaned) {
      return text(i18n.gettext("Please choose a quiz file"), 400);
    }
    /** @type {import("valibot").InferOutput<typeof QuizFile>} */
    let quizFile;
    try {
      quizFile = parse(QuizFile, JSON.parse(cleaned));
    } catch (error) {
      console.error(error);
      return text(i18n.gettext("Unsupported quiz file"), 400);
    }

    const { now } = dbSelect();

    /** @type {Map<string, string | undefined>} */
    const imageIds = new Map();
    for (const question of quizFile.questions) {
      const { image } = question;
      if (!image || imageIds.has(image)) {
        continue;
      }
      imageIds.set(image, undefined);
      const alt =
        question.imageAlt?.trim() ||
        sanitizeHtml(question.question, {
          allowedAttributes: {},
          allowedTags: []
        });
      try {
        const url = new URL(image);
        if (url.protocol != "http:" && url.protocol != "https:") {
          throw new Error(`Unsupported image protocol: ${url.protocol}`);
        }
        const stored = await downloadImage({ alt, createdAt: now, url: image });
        imageIds.set(image, stored.id);
      } catch (error) {
        console.warn(`Import skipped question image ${image}: ${error}`);
      }
    }

    const { author, description, questions, title } = quizFile;
    const slug = Slug(title, { locale: input.lang, lower: true });
    const [quiz] = db.Quiz.upsert({
      createdAt: now,
      creatorUsername: `@${encodeURIComponent(author.trim() || "ai")}@localhost`,
      description,
      slug,
      title
    });
    ok(quiz);
    let questionPriority = 0;
    for (const { choices, image, question, time } of questions) {
      const [insert] = db.Question.upsert({
        imageId: image ? imageIds.get(image) : undefined,
        priority: questionPriority++,
        question: sanitizeHtml(question, { allowedAttributes, allowedTags }),
        quizId: quiz.id,
        time: time * 1e3
      });
      ok(insert);
      let choicePriority = 0;
      for (const { answer, correct } of choices) {
        db.Choice.upsert({
          answer: sanitizeHtml(answer, { allowedAttributes, allowedTags }),
          correct: Number(correct),
          priority: choicePriority++,
          questionId: insert.id
        });
      }
    }

    return redirect(
      `/details/${encodeURIComponent(slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

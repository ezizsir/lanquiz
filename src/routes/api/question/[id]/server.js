import { getI18n } from "evikit";
import { endpoint, redirect, text } from "evikit/server";
import sanitizeHtml from "sanitize-html";

import { db, dbSelect } from "../../../../lib/db/index.js";
import {
  allowedImageExtension,
  maxImageBytes,
  removeImageIfUnused,
  storeImageBuffer
} from "../../../../lib/image.js";
import { QuestionIdPost } from "./types.js";

export const QuestionIdServer = {
  post: endpoint(QuestionIdPost, async ({ input }) => {
    const inputAnswer = (
      typeof input.answer == "string"
        ? [["0", input.answer]]
        : Object.entries(input.answer)
    ).map(([, value]) => value);
    const inputCorrect = (
      typeof input.correct == "string"
        ? [["0", input.correct]]
        : typeof input.correct == "object"
          ? Object.entries(input.correct)
          : []
    ).map(([, value]) => value);

    const i18n = await getI18n(input.lang);
    const { Quiz } = dbSelect();
    const found = Quiz.flatMap((quiz) =>
      quiz.Question.flatMap((question) =>
        question.id == input.id ? { question, quiz } : undefined
      )
    )
      .filter(Boolean)
      .at(0);
    if (!found) {
      return text(i18n.gettext("Question not found"), 404);
    }
    const { question, quiz } = found;
    const Choice = question.Choice.sort((a, b) => a.priority - b.priority);

    /** @type {{ imageId?: string | undefined, question: string, time: number }} */
    const set = { question: input.question, time: Number(input.time) };
    /** @type {string | undefined} */
    let replacedImageId;
    const plainQuestion = sanitizeHtml(input.question, {
      allowedAttributes: {},
      allowedTags: []
    });
    if (input.image) {
      const buffer = Buffer.from(await input.image.arrayBuffer());
      if (buffer.length > maxImageBytes) {
        return text(i18n.gettext("Image is too large"), 400);
      }
      if (!(await allowedImageExtension(buffer))) {
        return text(i18n.gettext("Unsupported image"), 400);
      }
      const image = await storeImageBuffer({
        alt: input.imageAlt?.trim() || plainQuestion,
        buffer,
        createdAt: Date.now()
      });
      set.imageId = image.id;
      replacedImageId = question.imageId;
    } else if (input.removeImage) {
      set.imageId = undefined;
      replacedImageId = question.imageId;
    }

    db.Question.update({ id: input.id, set });

    if (
      !input.image &&
      !input.removeImage &&
      question.image &&
      input.imageAlt != undefined
    ) {
      const alt = input.imageAlt.trim() || plainQuestion || question.image.alt;
      if (alt != question.image.alt) {
        db.Image.update({ id: question.image.id, set: { alt } });
      }
    }

    for (const { id, priority } of [
      ...Choice,
      ...Array.from({ length: 4 })
        .map(() => ({ answer: "", correct: 0, id: undefined }))
        .slice(question.Choice.length)
    ].map((choice, priority) => ({ ...choice, priority }))) {
      const answer = inputAnswer.at(priority);
      const correct = inputCorrect.find((value) => Number(value) == priority)
        ? 1
        : 0;
      if (answer) {
        if (id) {
          db.Choice.update({ id, set: { answer, correct, priority } });
        } else {
          db.Choice.upsert({ answer, correct, priority, questionId: input.id });
        }
      } else if (id) {
        db.Choice.delete({ id });
      }
    }
    for (const { id } of Choice.slice(inputAnswer.length)) {
      db.Choice.delete({ id });
    }

    if (replacedImageId && replacedImageId != set.imageId) {
      await removeImageIfUnused(replacedImageId);
    }

    return redirect(
      `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

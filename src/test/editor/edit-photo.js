import { render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { equal, ok } from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { unlink } from "node:fs/promises";
import { after, test } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { maxImageBytes } from "../../lib/image.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { DetailsSlugIdPage } from "../../routes/details/[slug]/[id]/page.js";

const pngA = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
const pngB = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

const quizIds = /** @type {string[]} */ ([]);
const imageIds = /** @type {string[]} */ ([]);

/** @param {Buffer} buffer */
function storageId(buffer) {
  return `${createHash("sha256").update(buffer).digest("hex")}.png`;
}

after(async () => {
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

test("The host can upload, replace and remove a question photo", async () => {
  const [quiz] = db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);
  quizIds.push(quiz.id);

  const [question] = db.Question.upsert({
    priority: 0,
    question: randomBytes(8).toString("hex"),
    quizId: quiz.id,
    time: 60e3
  });
  ok(question);

  const questionId = question.id;

  /** @returns {string | undefined} */
  function storedImageId() {
    const [row] = db.Question.select({ id: questionId });
    ok(row);
    return row.imageId;
  }

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  await jsdom(
    `${origin}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
  );
  const page = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" })
    )
  );
  await waitFor(() => page.getAllByText(i18n.gettext("Edit")).length);

  // useEnhance ignores submits for a second after each save.
  async function saveQuestion() {
    const save = page.getByText(i18n.gettext("Save"));
    await waitFor(() => ok(!save.className.includes("btn-disabled")), {
      timeout: 3000
    });
    save.click();
  }

  // Open the question editor: photo controls are there, no "Remove photo" yet.
  page.getAllByText(i18n.gettext("Edit"))[1]?.click();
  await waitFor(() => page.getByLabelText(i18n.gettext("Photo")));
  page.getByLabelText(i18n.gettext("Photo description"));
  equal(page.queryByLabelText(i18n.gettext("Remove photo")), null);

  // Upload a photo with alt text.
  const photo = /** @type {HTMLInputElement} */ (
    page.getByLabelText(i18n.gettext("Photo"))
  );
  Object.defineProperty(photo, "files", {
    configurable: true,
    value: [new File([pngA], "first.png")]
  });
  /** @type {HTMLInputElement} */ (
    page.getByLabelText(i18n.gettext("Photo description"))
  ).value = "Red pixel";
  await saveQuestion();

  await waitFor(() => ok(storedImageId()));
  const firstId = storedImageId();
  ok(firstId);
  imageIds.push(firstId);
  const [firstImage] = db.Image.select({ id: firstId });
  ok(firstImage);
  equal(firstImage.alt, "Red pixel");
  equal(firstImage.width, 1);
  equal(firstImage.height, 1);
  equal(firstImage.storageId, storageId(pngA));
  ok(existsSync(`storage/${firstImage.storageId}`));
  await waitFor(() =>
    ok(
      page.container.querySelector(
        `img[src="/storage/${firstImage.storageId}"]`
      )
    )
  );

  // Reopen the editor: alt is prefilled and the photo can be removed.
  await waitFor(() => page.getAllByText(i18n.gettext("Edit")).length);
  page.getAllByText(i18n.gettext("Edit"))[1]?.click();
  await waitFor(() => page.getByLabelText(i18n.gettext("Photo")));
  const altInput = /** @type {HTMLInputElement} */ (
    page.getByLabelText(i18n.gettext("Photo description"))
  );
  equal(altInput.value, "Red pixel");
  page.getByLabelText(i18n.gettext("Remove photo"));

  // Replace the photo and its alt text.
  const photo2 = /** @type {HTMLInputElement} */ (
    page.getByLabelText(i18n.gettext("Photo"))
  );
  Object.defineProperty(photo2, "files", {
    configurable: true,
    value: [new File([pngB], "second.png")]
  });
  altInput.value = "Blue pixel";
  await saveQuestion();

  await waitFor(() => ok(storedImageId() && storedImageId() != firstId));
  const secondId = storedImageId();
  ok(secondId);
  imageIds.push(secondId);
  const [secondImage] = db.Image.select({ id: secondId });
  ok(secondImage);
  equal(secondImage.alt, "Blue pixel");
  equal(secondImage.storageId, storageId(pngB));
  ok(existsSync(`storage/${secondImage.storageId}`));
  // The replaced image row and its file are cleaned up.
  equal(db.Image.select({ id: firstId }).length, 0);
  equal(existsSync(`storage/${firstImage.storageId}`), false);

  // Remove the photo.
  await waitFor(() => page.getAllByText(i18n.gettext("Edit")).length);
  page.getAllByText(i18n.gettext("Edit"))[1]?.click();
  await waitFor(() => page.getByLabelText(i18n.gettext("Photo")));
  page.getByLabelText(i18n.gettext("Remove photo")).click();
  await saveQuestion();

  await waitFor(() => equal(storedImageId(), undefined));
  equal(db.Image.select({ id: secondId }).length, 0);
  equal(existsSync(`storage/${secondImage.storageId}`), false);
});

test("Uploads that are not a small supported image are rejected without saving the question", async () => {
  const [quiz] = db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);
  quizIds.push(quiz.id);

  const questionText = randomBytes(8).toString("hex");
  const [question] = db.Question.upsert({
    priority: 0,
    question: questionText,
    quizId: quiz.id,
    time: 60e3
  });
  ok(question);

  const { origin } = await temporary({ api });
  const questionId = question.id;

  /** @param {File} image */
  async function upload(image) {
    const form = new FormData();
    form.append("answer", randomBytes(8).toString("hex"));
    form.append("image", image);
    form.append("question", randomBytes(8).toString("hex"));
    form.append("time", "60000");
    return fetch(`${origin}/api/question/${encodeURIComponent(questionId)}`, {
      body: form,
      headers: { "accept-language": "en" },
      method: "POST",
      redirect: "manual"
    });
  }

  const i18n = await getI18n("en");
  const text = await upload(new File(["not an image"], "notes.txt"));
  equal(text.status, 400);
  equal(await text.text(), i18n.gettext("Unsupported image"));

  const big = await upload(
    new File([Buffer.alloc(maxImageBytes + 1)], "big.png")
  );
  equal(big.status, 400);
  equal(await big.text(), i18n.gettext("Image is too large"));

  const [stored] = db.Question.select({ id: question.id });
  ok(stored);
  equal(stored.imageId, undefined);
  equal(stored.question, questionText);
});

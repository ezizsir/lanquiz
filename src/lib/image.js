import { fileTypeFromBuffer } from "file-type";
import { imageSize } from "image-size";
import { ok } from "node:assert/strict";
import { createHash } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";

import { db } from "./db/index.js";
import { storageFile } from "./storage.js";

export const maxImageBytes = 5 * 1024 * 1024;

export const allowedImageTypes = ["gif", "jpg", "png", "webp"];

/**
 * Returns the file extension for a supported image buffer, or undefined when
 * the bytes are not a GIF, JPEG, PNG or WebP image.
 *
 * @param {Buffer} buffer
 */
export async function allowedImageExtension(buffer) {
  const fileType = await fileTypeFromBuffer(buffer);
  return fileType && allowedImageTypes.includes(fileType.ext)
    ? fileType.ext
    : undefined;
}

/**
 * Downloads an image URL (Kahoot CDN, quiz file image, theme) and stores it
 * under the URL as the Image id.
 *
 * @param {{ alt: string, createdAt: number, height?: number, url: string, width?: number }} props
 */
export async function downloadImage({ alt, createdAt, height, url, width }) {
  const response = await fetch(url);
  ok(response.ok, `Image download failed with ${response.status}: ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  return storeImageBuffer({
    alt,
    buffer,
    createdAt,
    height,
    id: url,
    width
  });
}

/**
 * Deletes an Image row (and its storage file when no other Image row shares
 * it) if no quiz cover/theme or question uses it anymore.
 *
 * @param {string | undefined} imageId
 */
export async function removeImageIfUnused(imageId) {
  if (!imageId) {
    return;
  }
  if (
    db.Quiz.select({ coverId: imageId }).length ||
    db.Quiz.select({ themeId: imageId }).length ||
    db.Question.select({ imageId }).length
  ) {
    return;
  }
  const [image] = db.Image.select({ id: imageId });
  if (!image) {
    return;
  }
  db.Crop.delete({ imageId });
  db.Image.delete({ id: imageId });
  const shared = db.Image.select({ storageId: image.storageId }).length > 0;
  if (!shared) {
    await unlink(storageFile(image.storageId)).catch((error) => {
      const { code } = /** @type {NodeJS.ErrnoException} */ (error);
      if (code != "ENOENT") {
        throw error;
      }
    });
  }
}

/**
 * Stores an image buffer in storage/ under its SHA-256 and upserts the Image
 * row. Missing dimensions are measured from the buffer.
 *
 * @param {{ alt: string, buffer: Buffer, createdAt: number, height?: number | undefined, id?: string | undefined, width?: number | undefined }} props
 */
export async function storeImageBuffer({
  alt,
  buffer,
  createdAt,
  height = 0,
  id,
  width = 0
}) {
  const ext = await allowedImageExtension(buffer);
  ok(ext);
  const storageId = `${createHash("sha256").update(buffer).digest("hex")}.${ext}`;
  await writeFile(storageFile(storageId), buffer);
  if (!height || !width) {
    ({ height, width } = imageSize(buffer));
  }
  const [image] = db.Image.upsert({
    alt,
    createdAt,
    height,
    id,
    storageId,
    width
  });
  ok(image);
  return image;
}

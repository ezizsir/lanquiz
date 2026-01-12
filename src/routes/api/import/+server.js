import { eq } from "drizzle-orm";
import { fileTypeFromBuffer } from "file-type";
import { ok } from "node:assert/strict";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import sanitizeHtml from "sanitize-html";
import { isResponseError, isValidationError, up } from "up-fetch";
import {
  array,
  boolean,
  nullish,
  number,
  object,
  optional,
  parse,
  picklist,
  string
} from "valibot";

import { Endpoint } from "../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../lib/server/db/index.js";
import {
  AskTable,
  ChoiceTable,
  CropTable,
  HostTable,
  ImageTable,
  PickTable,
  PlayTable,
  QuestionTable,
  QuizTable
} from "../../../lib/server/db/schema.js";
import { apiImportPostInput } from "./$types.js";

const allowedTags = ["b", "i"];

/** @type {Record<string, sanitizeHtml.AllowedAttribute[]>} */
const allowedAttributes = {};

const ImageMetadata = object({
  altText: optional(string()),
  crop: optional(
    object({
      origin: object({ x: number(), y: number() }),
      target: object({ x: number(), y: number() })
    })
  ),
  // Example where height and width are undefined: "MED 286 Programmatic Review/CMA/CCMA".
  // That quiz has no cover but has coverMetadata, which is empty.
  height: optional(number()),
  width: optional(number())
});

const Card = object({
  cover: optional(string()),
  coverMetadata: optional(ImageMetadata),
  creator_username: string(),
  description: string(),
  slug: string(),
  title: string(),
  uuid: string()
});

/** @param {{ alt: string, createdAt: number, metadata: import("valibot").InferOutput<typeof ImageMetadata>, url: string }} props */
async function cacheImage({ alt, createdAt, metadata, url }) {
  const { crop, height = 0, width = 0 } = metadata;
  alt = metadata.altText || alt;

  const buffer = Buffer.from(
    await (await (await fetch(url)).blob()).arrayBuffer()
  );
  const fileType = await fileTypeFromBuffer(buffer);
  ok(fileType);
  const { ext } = fileType;
  parse(picklist(["gif", "jpg", "png", "webp"]), ext);
  const storageId = `${createHash("sha256").update(buffer).digest("hex")}.${ext}`;
  await writeFile(`storage/${storageId}`, buffer);

  await db
    .insert(ImageTable)
    .values({ alt, createdAt, height, id: url, storageId, width })
    .onConflictDoUpdate({
      set: { alt, createdAt, height, storageId, width },
      target: ImageTable.id
    });

  if (crop) {
    await db
      .insert(CropTable)
      .values({
        imageId: url,
        originX: crop.origin.x,
        originY: crop.origin.y,
        targetX: crop.target.x,
        targetY: crop.target.y
      })
      .onConflictDoUpdate({
        set: {
          originX: crop.origin.x,
          originY: crop.origin.y,
          targetX: crop.target.x,
          targetY: crop.target.y
        },
        target: CropTable.imageId
      });
  }
}

export const apiImportServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiImportPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const host = "https://create.kahoot.it";
    const cdn = "https://images-cdn.kahoot.it";
    const kahoot = up(fetch, () => ({ baseUrl: host }));

    const intl = await getIntl([input.lang]);
    const { now, Quiz } = await dbSelect();
    let quizId = input.quizId.trim().replace(/\?.*/, "").split("/").at(-1);
    if (!quizId) {
      let { creatorUsername, title } = input;
      creatorUsername = creatorUsername.trim();
      title = title.trim();
      if (!title || title.length < 10) {
        return Endpoint.text(
          intl.formatMessage({ id: "Please search or enter URL" }),
          400
        );
      }
      const { entities } = await kahoot("/rest/kahoots", {
        params: { query: title },
        schema: object({ entities: array(object({ card: Card })) })
      });
      const entity = creatorUsername
        ? entities.find(({ card: { creator_username } }) =>
            creator_username
              .toLowerCase()
              .includes(creatorUsername.toLowerCase())
          )
        : entities.at(0);
      if (!entity) {
        return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 400);
      }
      quizId = entity.card.uuid;
    }

    let restKahootsIdCard;
    try {
      restKahootsIdCard = await kahoot(
        `/rest/kahoots/${encodeURIComponent(quizId)}/card/`,
        {
          params: { includeKahoot: "true" },
          schema: object({
            card: Card,
            kahoot: object({
              questions: array(
                object({
                  choices: optional(
                    array(object({ answer: string(), correct: boolean() }))
                  ),
                  description: optional(string()),
                  image: optional(string()),
                  imageMetadata: optional(ImageMetadata),
                  layout: picklist(["CLASSIC", "TOP_IMAGE", "TRUE_FALSE"]),
                  media: optional(
                    array(
                      object({
                        height: number(),
                        url: string(),
                        width: number()
                      })
                    )
                  ),
                  question: optional(string()),
                  time: optional(number()),
                  title: optional(string()),
                  type: picklist(["quiz", "content"])
                })
              ),
              themeId: nullish(string())
            })
          })
        }
      );
    } catch (e) {
      if (isResponseError(e) && e.status == 400) {
        return Endpoint.text(
          intl.formatMessage({ id: "Unsupported URL" }),
          400
        );
      } else if (isValidationError(e)) {
        return Endpoint.text(
          intl.formatMessage({ id: "Quiz has unsupported features" }),
          400
        );
      } else {
        throw e;
      }
    }
    const {
      card: {
        cover,
        coverMetadata,
        creator_username,
        description,
        slug,
        title
      },
      kahoot: { questions, themeId }
    } = restKahootsIdCard;
    if (cover && coverMetadata) {
      await cacheImage({
        alt: `${title}. ${description}`,
        createdAt: now,
        metadata: coverMetadata,
        url: cover
      });
    }
    const creatorUsername = `@${encodeURIComponent(creator_username)}@kahoot.it`;
    await db
      .insert(QuizTable)
      .values({
        coverId: cover,
        createdAt: now,
        creatorUsername,
        description,
        id: quizId,
        slug,
        title
      })
      .onConflictDoUpdate({
        set: {
          coverId: cover,
          createdAt: now,
          creatorUsername,
          description,
          slug,
          title
        },
        target: QuizTable.id
      });

    for (const { Host, id, Question } of Quiz.filter(
      ({ id }) => id == quizId
    )) {
      for (const { pin } of Host) {
        await db.delete(AskTable).where(eq(AskTable.hostPin, pin));
      }
      for (const { pin, Play } of Host) {
        for (const { id: playId } of Play) {
          await db.delete(PickTable).where(eq(PickTable.playId, playId));
        }
        await db.delete(PlayTable).where(eq(PlayTable.hostPin, pin));
      }
      await db.delete(HostTable).where(eq(HostTable.quizId, id));
      for (const { id: questionId } of Question) {
        await db
          .delete(ChoiceTable)
          .where(eq(ChoiceTable.questionId, questionId));
      }
      await db.delete(QuestionTable).where(eq(QuestionTable.quizId, id));
    }
    let questionPriority = 0;
    for (const {
      choices,
      description,
      image,
      imageMetadata,
      media,
      question,
      time = 10e3,
      title
    } of questions) {
      const alt = sanitizeHtml(
        [question, title, description].filter(Boolean).join(" - "),
        { allowedAttributes, allowedTags }
      );
      if (image && imageMetadata) {
        await cacheImage({
          alt,
          createdAt: now,
          metadata: imageMetadata,
          url: image
        });
      }
      if (media && media.length) {
        await cacheImage({
          alt,
          createdAt: now,
          metadata: { height: media[0].height, width: media[0].width },
          url: media[0].url
        });
      }
      const [{ id: questionId }] = await db
        .insert(QuestionTable)
        .values({
          imageId: media?.length ? media[0].url : image,
          priority: questionPriority++,
          question: alt,
          quizId: quizId,
          time
        })
        .returning();
      let choicePriority = 0;
      for (const { answer, correct } of choices || []) {
        await db.insert(ChoiceTable).values({
          answer: sanitizeHtml(answer, { allowedAttributes, allowedTags }),
          correct: Number(correct),
          priority: choicePriority++,
          questionId
        });
      }
    }

    if (themeId) {
      const {
        background: { id },
        name
      } = await kahoot(`/rest/themes/${themeId}`, {
        schema: object({
          background: object({ id: string() }),
          name: string()
        })
      });
      const url = (() => {
        const url = new URL(cdn);
        url.pathname = `/${encodeURIComponent(id)}`;
        url.searchParams.set("auto", "webp");
        url.searchParams.set("dpr", "1");
        return url;
      })().toString();
      await cacheImage({
        alt: name,
        createdAt: now,
        metadata: { height: 0, width: 0 }, // FIXME
        url
      });
      await db
        .update(QuizTable)
        .set({ themeId: url })
        .where(eq(QuizTable.id, quizId));
    }

    return Endpoint.redirect(
      `/details/${encodeURIComponent(slug)}/${encodeURIComponent(quizId)}`,
      302
    );
  })
};

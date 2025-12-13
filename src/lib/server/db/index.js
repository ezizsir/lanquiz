import Database from "better-sqlite3";
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";

import * as schema from "./schema.js";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

const client = new Database(process.env.DATABASE_URL.replace("file:", ""));

export const db = drizzle(client, { schema });

/** @param {{ imageIds: (null | string | undefined)[] }} props */
export async function dbContent({ imageIds }) {
  const Content = await db.query.ContentTable.findMany({
    where: inArray(
      schema.ContentTable.imageId,
      imageIds.filter(Boolean).map(String)
    ),
  });
  return { Content };
}

export async function dbSelect() {
  const now = Date.now();
  const User = await db.query.UserTable.findMany();
  const Quiz = (
    await db.query.QuizTable.findMany({
      with: {
        cover: true,
        Host: {
          with: {
            Ask: true,
            Play: { with: { Pick: true } },
          },
        },
        Question: { with: { Choice: true, Image: true } },
        theme: true,
      },
    })
  ).map((quiz) => ({
    ...quiz,
    Host: quiz.Host.map((host) => ({
      ...host,
      Play: host.Play.map((play) => ({
        ...play,
        score: play.Pick.filter(({ choiceId }) =>
          quiz.Question.some(({ Choice }) =>
            Choice.some(({ correct, id }) => id == choiceId && correct)
          )
        ).length,
        user: User.filter(({ id }) => id == play.userId)[0],
      })).sort((a, b) => b.score - a.score),
      unanswered: quiz.Question.filter(
        ({ Choice, id, time }) =>
          host.Ask.some(
            ({ createdAt, questionId }) =>
              questionId == id && createdAt >= now - time
          ) &&
          !host.Play.every(({ Pick }) =>
            Pick.some(({ choiceId }) => Choice.some(({ id }) => id == choiceId))
          )
      ),
    })),
  }));
  return { now, Quiz, User };
}

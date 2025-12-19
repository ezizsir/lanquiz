import Database from "better-sqlite3";
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import orderBy from "lodash/orderBy.js";

import * as schema from "./schema.js";

const client = new Database("data/local.db");

export const db = drizzle(client, { schema });

/** @param {{ imageIds: (null | string | undefined)[] }} props */
export async function dbContent({ imageIds }) {
  const Content = await db.query.ContentTable.findMany({
    where: inArray(
      schema.ContentTable.imageId,
      imageIds.filter(Boolean).map(String)
    )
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
            Play: { with: { Pick: true } }
          }
        },
        Question: { with: { Choice: true, Image: true } },
        theme: true
      }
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
        ).reduce(
          ({ streak, sum }, { choiceId, createdAt }) => {
            const question = quiz.Question.find(({ Choice }) =>
              Choice.some(({ id }) => id == choiceId)
            );
            const ask = host.Ask.find(
              ({ questionId }) => questionId == question?.id
            );
            const plus =
              question && ask
                ? Math.floor(
                    (1 - (createdAt - ask.createdAt) / question.time) *
                      500 *
                      (streak == 1
                        ? 1.125
                        : streak == 2
                          ? 1.25
                          : streak >= 3
                            ? 1.5
                            : 1)
                  )
                : 0;
            return { streak: plus ? streak + 1 : 0, sum: sum + plus };
          },
          { streak: 0, sum: 0 }
        ),
        user: User.filter(({ id }) => id == play.userId)[0]
      })).sort((a, b) => b.score.sum - a.score.sum),
      question: orderBy(
        quiz.Question.map((question) => ({
          Ask: orderBy(
            host.Ask.filter(({ questionId }) => questionId == question.id),
            ({ createdAt }) => createdAt
          ).at(-1),
          question
        })),
        ({ Ask }) => Ask?.createdAt
      )
        .filter(({ Ask }) => Ask)
        .map(({ Ask, question }) => ({
          ...question,
          expired: !!Ask && Ask.createdAt <= now - question.time,
          unanswered: !host.Play.every(({ Pick }) =>
            Pick.some(({ choiceId }) =>
              question.Choice.some(({ id }) => id == choiceId)
            )
          )
        }))
        .at(-1)
    }))
  }));
  return { now, Quiz, User };
}

import { sqlite } from "evikit/sqlite";
import orderBy from "lodash/orderBy.js";
import { ok } from "node:assert/strict";

import pkg from "../../../package.json" with { type: "json" };
import * as schema from "./schema.js";

export const db = sqlite({ pkg, schema });

export function dbSelect() {
  const now = Date.now();
  const User = db.User.select();
  const quizRows = db.Quiz.select({
    with: {
      cover: true,
      Question: { with: { Choice: true, image: true } },
      theme: true
    }
  });
  // Evikit's select() flattens every nested relation into one join, so
  // Host(Ask, Play(Pick, user)) multiplies asks by plays by picks and then
  // spends hundreds of ms deduplicating the rows in JS. Load each branch
  // separately and stitch them with Maps instead.
  const hostRows = db.Quiz.select({ with: { Host: true } });
  const askRows = db.Host.select({ with: { Ask: true } });
  const playRows = db.Host.select({
    with: { Play: { with: { Pick: true, user: true } } }
  });
  const hostsByQuizId = new Map(hostRows.map(({ Host, id }) => [id, Host]));
  const asksByPin = new Map(askRows.map(({ Ask, pin }) => [pin, Ask]));
  const playsByPin = new Map(playRows.map(({ pin, Play }) => [pin, Play]));
  const Quiz = quizRows.map((quiz) => ({
    ...quiz,
    Host: (hostsByQuizId.get(quiz.id) || []).map((host) => {
      const Ask = asksByPin.get(host.pin) || [];
      const rawPlay = playsByPin.get(host.pin) || [];
      return {
        ...host,
        Ask,
        Play: rawPlay
          .map((play) => ({
            ...play,
            score: Ask.reduce(
              ({ streak, sum }, ask) => {
                const question = quiz.Question.find(
                  ({ id }) => id == ask.questionId
                );
                const pick = play.Pick.find(({ choiceId }) =>
                  question?.Choice.some(({ id }) => id == choiceId)
                );
                const correct = question?.Choice.some(
                  ({ correct, id }) => id == pick?.choiceId && correct
                );
                const plus =
                  question && pick && correct
                    ? Math.floor(
                        (0.5 +
                          0.5 *
                            (1 -
                              (pick.createdAt - ask.createdAt) /
                                question.time)) *
                          500 *
                          (streak == 2
                            ? 1.05
                            : streak == 3
                              ? 1.1
                              : streak >= 4
                                ? 1.15
                                : 1)
                      )
                    : 0;
                return { streak: plus ? streak + 1 : 0, sum: sum + plus };
              },
              { streak: 0, sum: 0 }
            ),
            user: (() => {
              const { user } = play;
              ok(user);
              return user;
            })()
          }))
          .sort((a, b) => b.score.sum - a.score.sum),
        question: orderBy(
          quiz.Question.map((question) => ({
            Ask: orderBy(
              Ask.filter(({ questionId }) => questionId == question.id),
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
            unanswered: !rawPlay.every(({ Pick }) =>
              Pick.some(({ choiceId }) =>
                question.Choice.some(({ id }) => id == choiceId)
              )
            )
          }))
          .at(-1)
      };
    })
  }));
  return { now, Quiz, User };
}

import { deepEqual, equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { joinPlay } from "../../lib/join.js";
import { temporary } from "../../lib/testing.js";

/**
 * @typedef {{ host: { Play: { id: string }[], question?: { id: string } | undefined }, review?: { choices: { choiceId: string, count: number, correct: boolean }[], players: { choiceId?: string, playId: string, status: string }[], questionId: string } | undefined, stats?: any }} HostPayload
 */

/**
 * @param {string} url
 * @returns {Promise<HostPayload>}
 */
async function getHost(url) {
  const response = await fetch(url);
  equal(response.status, 200);
  return /** @type {HostPayload} */ (await response.json());
}

test("End-of-quiz stats cover players and questions with exact numbers only when finished.", async () => {
  const base = Date.now();
  const time = 60e3;

  const [quiz] = db.Quiz.upsert({
    createdAt: base,
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);
  after(() => {
    db.Quiz.delete({ id: quiz.id });
  });

  const [question0, question1] = db.Question.upsert(
    {
      priority: 0,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time
    },
    {
      priority: 1,
      question: randomBytes(8).toString("hex"),
      quizId: quiz.id,
      time
    }
  );
  ok(question0);
  ok(question1);
  after(() => {
    db.Question.delete({ id: [question0.id, question1.id] });
  });

  const [c0, c1, c2] = db.Choice.upsert(
    {
      answer: randomBytes(8).toString("hex"),
      correct: 1,
      priority: 0,
      questionId: question0.id
    },
    {
      answer: randomBytes(8).toString("hex"),
      correct: 0,
      priority: 1,
      questionId: question0.id
    },
    {
      answer: randomBytes(8).toString("hex"),
      correct: 0,
      priority: 2,
      questionId: question0.id
    }
  );
  ok(c0);
  ok(c1);
  ok(c2);
  const [d0, d1] = db.Choice.upsert(
    {
      answer: randomBytes(8).toString("hex"),
      correct: 1,
      priority: 0,
      questionId: question1.id
    },
    {
      answer: randomBytes(8).toString("hex"),
      correct: 0,
      priority: 1,
      questionId: question1.id
    }
  );
  ok(d0);
  ok(d1);
  after(() => {
    db.Choice.delete({ id: [c0.id, c1.id, c2.id, d0.id, d1.id] });
  });

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  const [host] = db.Host.upsert({ createdAt: base, pin, quizId: quiz.id });
  ok(host);
  after(() => {
    db.Host.delete({ pin });
  });

  const playA = joinPlay({ host, now: base });
  const playB = joinPlay({ host, now: base });
  after(() => {
    const playIds = [playA.id, playB.id];
    db.Pick.delete({ playId: playIds });
    db.Play.delete({ id: playIds });
    db.User.delete({ id: [playA.userId, playB.userId] });
  });

  after(() => {
    db.Ask.delete({ hostPin: pin });
  });

  const { origin } = await temporary({ api });
  const hostUrl = `${origin}/api/host/${pin}?lang=en`;

  // Lobby: no current question, so neither review nor stats.
  {
    const payload = await getHost(hostUrl);
    equal(payload.review, undefined);
    equal(payload.stats, undefined);
  }

  // First question asked and already expired (time 60 s, asked 70 s ago).
  const ask0At = base - 70_000;
  const [ask0] = db.Ask.upsert({
    createdAt: ask0At,
    hostPin: pin,
    questionId: question0.id
  });
  ok(ask0);
  {
    const payload = await getHost(hostUrl);
    ok(payload.review);
    equal(payload.review.questionId, question0.id);
    deepEqual(
      payload.review.players.map(({ playId, status }) => ({ playId, status })),
      [
        { playId: playA.id, status: "none" },
        { playId: playB.id, status: "none" }
      ]
    );
    deepEqual(
      payload.review.choices.map(({ choiceId, count }) => ({
        choiceId,
        count
      })),
      [
        { choiceId: c0.id, count: 0 },
        { choiceId: c1.id, count: 0 },
        { choiceId: c2.id, count: 0 }
      ]
    );
    // Still one unasked question left: not finished.
    equal(payload.stats, undefined);
  }

  // A answers question 0 correctly; B answers it wrong.
  db.Pick.upsert(
    {
      choiceId: c0.id,
      createdAt: ask0At + 1000,
      playId: playA.id
    },
    {
      choiceId: c1.id,
      createdAt: ask0At + 2000,
      playId: playB.id
    }
  );
  {
    const payload = await getHost(hostUrl);
    ok(payload.review);
    equal(payload.review.questionId, question0.id);
    const byPlayId = new Map(
      payload.review.players.map((row) => [row.playId, row])
    );
    deepEqual(byPlayId.get(playA.id), {
      choiceId: c0.id,
      playId: playA.id,
      status: "correct"
    });
    deepEqual(byPlayId.get(playB.id), {
      choiceId: c1.id,
      playId: playB.id,
      status: "wrong"
    });
    deepEqual(
      payload.review.choices.map(({ choiceId, correct, count }) => ({
        choiceId,
        correct,
        count
      })),
      [
        { choiceId: c0.id, correct: true, count: 1 },
        { choiceId: c1.id, correct: false, count: 1 },
        { choiceId: c2.id, correct: false, count: 0 }
      ]
    );
    equal(payload.stats, undefined);
  }

  // Second question asked just now: active and unanswered, not finished.
  const ask1At = base - 1000;
  const [ask1] = db.Ask.upsert({
    createdAt: ask1At,
    hostPin: pin,
    questionId: question1.id
  });
  ok(ask1);
  {
    const payload = await getHost(hostUrl);
    ok(payload.review);
    equal(payload.review.questionId, question1.id);
    deepEqual(
      payload.review.players.map(({ playId, status }) => ({ playId, status })),
      [
        { playId: playA.id, status: "none" },
        { playId: playB.id, status: "none" }
      ]
    );
    equal(payload.stats, undefined);
  }

  // A answers question 1 correctly; B does not answer it.
  db.Pick.upsert({
    choiceId: d0.id,
    createdAt: ask1At + 1000,
    playId: playA.id
  });
  {
    // B has not answered, the question has not expired and is not revealed.
    const payload = await getHost(hostUrl);
    ok(payload.review);
    equal(payload.stats, undefined);
  }

  // The host reveals the last question: the quiz is finished.
  db.Ask.update({ id: ask1.id, set: { revealedAt: base } });
  {
    const payload = await getHost(hostUrl);
    ok(payload.stats);

    // Players are in the same order as the host leaderboard.
    deepEqual(
      /** @type {{ playId: string }[]} */ (payload.stats.players).map(
        ({ playId }) => playId
      ),
      /** @type {{ id: string }[]} */ (payload.host.Play).map(({ id }) => id)
    );

    deepEqual(payload.stats, {
      askedQuestions: 2,
      averageAccuracy: 0.5,
      averageScore: 495,
      correctPicks: 2,
      players: [
        {
          accuracy: 1,
          answered: 2,
          answers: [
            { choiceId: c0.id, questionId: question0.id, status: "correct" },
            { choiceId: d0.id, questionId: question1.id, status: "correct" }
          ],
          correct: 2,
          noAnswer: 0,
          playId: playA.id,
          rank: 1,
          score: { streak: 2, sum: 990 },
          userId: playA.userId,
          wrong: 0
        },
        {
          accuracy: 0,
          answered: 1,
          answers: [
            { choiceId: c1.id, questionId: question0.id, status: "wrong" },
            { questionId: question1.id, status: "none" }
          ],
          correct: 0,
          noAnswer: 1,
          playId: playB.id,
          rank: 2,
          score: { streak: 0, sum: 0 },
          userId: playB.userId,
          wrong: 1
        }
      ],
      questions: [
        {
          accuracy: 0.5,
          answered: 2,
          asked: true,
          choices: [
            {
              answer: c0.answer,
              choiceId: c0.id,
              correct: true,
              count: 1
            },
            {
              answer: c1.answer,
              choiceId: c1.id,
              correct: false,
              count: 1
            },
            {
              answer: c2.answer,
              choiceId: c2.id,
              correct: false,
              count: 0
            }
          ],
          correct: 1,
          index: 0,
          noAnswer: 0,
          question: question0.question,
          questionId: question0.id,
          time,
          wrong: 1
        },
        {
          accuracy: 0.5,
          answered: 1,
          asked: true,
          choices: [
            {
              answer: d0.answer,
              choiceId: d0.id,
              correct: true,
              count: 1
            },
            {
              answer: d1.answer,
              choiceId: d1.id,
              correct: false,
              count: 0
            }
          ],
          correct: 1,
          index: 1,
          noAnswer: 1,
          question: question1.question,
          questionId: question1.id,
          time,
          wrong: 0
        }
      ],
      totalPicks: 3,
      totalPlayers: 2,
      totalQuestions: 2
    });

    // Review stays available at the end.
    ok(payload.review);
    equal(payload.review.questionId, question1.id);
  }
});

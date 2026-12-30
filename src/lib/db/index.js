import { sqlite } from "evikit/sqlite";
import { ok } from "node:assert/strict";

import pkg from "../../../package.json" with { type: "json" };
import * as schema from "./schema.js";

export const db = sqlite({ pkg, schema });

/** @typedef {import("valibot").InferOutput<typeof schema.User>} UserRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Image>} ImageRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Quiz>} QuizRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Question>} QuestionRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Choice>} ChoiceRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Host>} HostRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Play>} PlayRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Ask>} AskRow */
/** @typedef {import("valibot").InferOutput<typeof schema.Pick>} PickRow */

/** @typedef {QuestionRow & { Choice: ChoiceRow[], image?: ImageRow | undefined }} QuestionView */
/** @typedef {{ streak: number, sum: number }} Score */
/** @typedef {PlayRow & { Pick: PickRow[], score: Score, user: UserRow }} PlayView */
/** @typedef {{ ask: AskRow, question: QuestionView, unanswered: boolean }} CurrentQuestion */
/** @typedef {{
 *   host: HostRow,
 *   quiz: QuizRow,
 *   questions: QuestionRow[],
 *   asks: AskRow[],
 *   imageById: Map<string, ImageRow>,
 *   plays: PlayView[],
 *   current: CurrentQuestion | undefined
 * }} HostSnapshot */

/**
 * The original whole-database snapshot, kept exported and semantically
 * unchanged for callers that need every quiz (e.g. score tests).
 */
export function dbSelect() {
  const now = Date.now();
  const User = db.User.select();
  const quizRows = db.Quiz.select();
  const imageRows = db.Image.select();
  const questionRows = db.Question.select();
  const choiceRows = db.Choice.select();
  const hostRows = db.Host.select();
  const askRows = db.Ask.select();
  const playRows = db.Play.select();
  const pickRows = db.Pick.select();

  const imageById = indexBy(imageRows, ({ id }) => id);
  const userById = indexBy(User, ({ id }) => id);
  const questionsByQuizId = groupBy(questionRows, ({ quizId }) => quizId);
  const choicesByQuestionId = groupBy(
    choiceRows,
    ({ questionId }) => questionId
  );
  const hostsByQuizId = groupBy(hostRows, ({ quizId }) => quizId);
  const asksByPin = groupBy(askRows, ({ hostPin }) => hostPin);
  const playsByPin = groupBy(playRows, ({ hostPin }) => hostPin);
  const picksByPlayId = groupBy(pickRows, ({ playId }) => playId);

  const Quiz = quizRows.map((quiz) => {
    const rawQuestions = questionsByQuizId.get(String(quiz.id)) || [];
    const Question = rawQuestions.map((question) => ({
      ...question,
      Choice: choicesByQuestionId.get(String(question.id)) || [],
      image: imageById.get(String(question.imageId))
    }));
    const choices = Question.flatMap(({ Choice }) => Choice);
    const Host = (hostsByQuizId.get(String(quiz.id)) || []).map((host) => {
      const Ask = asksByPin.get(String(host.pin)) || [];
      const rawPlay = playsByPin.get(String(host.pin)) || [];
      const hostPicks = rawPlay.flatMap(
        (play) => picksByPlayId.get(String(play.id)) || []
      );
      const scores = scorePlays({
        asks: Ask,
        choices,
        picks: hostPicks,
        plays: rawPlay,
        questions: rawQuestions
      });
      const Play = rawPlay
        .map((play) => {
          const user = userById.get(String(play.userId));
          ok(user);
          return {
            ...play,
            Pick: picksByPlayId.get(String(play.id)) || [],
            score: scores.get(String(play.id)) || { streak: 0, sum: 0 },
            user
          };
        })
        .sort((a, b) => b.score.sum - a.score.sum);
      const current = findCurrentQuestion({
        asks: Ask,
        picksByPlayId,
        plays: Play,
        questions: Question
      });
      return {
        ...host,
        Ask,
        Play,
        question: current
          ? {
              ...current.question,
              expired: current.ask.createdAt <= now - current.question.time,
              unanswered: current.unanswered
            }
          : undefined
      };
    });
    return {
      ...quiz,
      cover: imageById.get(String(quiz.coverId)),
      Host,
      Question,
      theme: imageById.get(String(quiz.themeId))
    };
  });
  return { now, Quiz, User };
}

/** @param {number} pin */
export function selectHostByPin(pin) {
  return db.Host.select({ pin })[0];
}

/**
 * Host ask POST lookup: the host and its first unasked question.
 *
 * @param {number} pin
 */
export function selectNextQuestion(pin) {
  const host = selectHostByPin(pin);
  if (!host) return undefined;
  const questions = db.Question.select({ quizId: host.quizId });
  const asked = new Set(
    db.Ask.select({ hostPin: host.pin }).map(({ questionId }) =>
      String(questionId)
    )
  );
  const question = questions.find(({ id }) => !asked.has(String(id)));
  return { host, question };
}

/** @param {string} id */
export function selectPlayById(id) {
  return db.Play.select({ id })[0];
}

/**
 * Pick POST lookup: the play, its host/quiz, the active ask and question,
 * that question's choices and the play's picks.
 *
 * @param {string} playId
 */
export function selectPlayPickContext(playId) {
  const play = selectPlayById(playId);
  if (!play) return undefined;
  const host = selectHostByPin(play.hostPin);
  if (!host) return undefined;
  const quiz = selectQuizById(host.quizId);
  if (!quiz) return undefined;
  const questions = db.Question.select({ quizId: quiz.id });
  const asks = db.Ask.select({ hostPin: host.pin });
  const current = findLatestAsked({
    asks,
    questions: questions.map((question) => ({ ...question, Choice: [] }))
  });
  if (!current) {
    return {
      ask: undefined,
      asks,
      host,
      picks: [],
      play,
      question: undefined,
      quiz
    };
  }
  const Choice = db.Choice.select({ questionId: current.question.id });
  const picks = db.Pick.select({ playId: play.id });
  return {
    ask: current.ask,
    asks,
    host,
    picks,
    play,
    question: { ...current.question, Choice },
    quiz
  };
}

/**
 * @param {string} playId
 */
export function selectPlayUser(playId) {
  const play = selectPlayById(playId);
  if (!play) return undefined;
  const user = db.User.select({ id: play.userId })[0];
  if (!user) return undefined;
  return { play, user };
}

// ---------------------------------------------------------------------------
// Narrow selectors for POST handlers and non-live pages.
// ---------------------------------------------------------------------------

/** @param {string} id */
export function selectQuestionById(id) {
  return db.Question.select({ id })[0];
}

/**
 * Question editor POST lookup: one question with its choices and image,
 * plus its quiz.
 *
 * @param {string} id
 */
export function selectQuestionDetails(id) {
  const question = selectQuestionById(id);
  if (!question) return undefined;
  const quiz = selectQuizById(question.quizId);
  if (!quiz) return undefined;
  const Choice = db.Choice.select({ questionId: question.id });
  const [image] = question.imageId
    ? db.Image.select({ id: question.imageId })
    : [];
  return { question: { ...question, Choice, image }, quiz };
}

/** @param {string} quizId */
export function selectQuestionsByQuizId(quizId) {
  return db.Question.select({ quizId });
}

/**
 * @param {string} quizId
 * @returns {QuestionView[]}
 */
export function selectQuestionsWithChoices(quizId) {
  const questions = db.Question.select({ quizId });
  if (!questions.length) return [];
  const choices = db.Choice.select({
    questionId: questions.map(({ id }) => id)
  });
  const choicesByQuestionId = groupBy(choices, ({ questionId }) => questionId);
  const imageIds = questions
    .map(({ imageId }) => imageId)
    .filter((id) => id != undefined);
  const images = imageIds.length ? db.Image.select({ id: imageIds }) : [];
  const imageById = indexBy(images, ({ id }) => id);
  return questions.map((question) => ({
    ...question,
    Choice: choicesByQuestionId.get(String(question.id)) || [],
    image: imageById.get(String(question.imageId))
  }));
}

/** @param {string} id */
export function selectQuizById(id) {
  return db.Quiz.select({ id })[0];
}

/**
 * Details/editor page payload: the quiz with its questions, choices and
 * images, but without hosts, plays or picks.
 *
 * @param {string} id
 */
export function selectQuizDetails(id) {
  const quiz = selectQuizById(id);
  if (!quiz) return undefined;
  const Question = selectQuestionsWithChoices(quiz.id);
  const imageIds = [
    ...new Set(
      [quiz.coverId, quiz.themeId, ...Question.map(({ imageId }) => imageId)]
        .filter((imageId) => imageId != undefined)
        .map(String)
    )
  ];
  const images = imageIds.length ? db.Image.select({ id: imageIds }) : [];
  const imageById = indexBy(images, ({ id: imageId }) => imageId);
  return {
    ...quiz,
    cover: imageById.get(String(quiz.coverId)),
    images,
    Question,
    theme: imageById.get(String(quiz.themeId))
  };
}

/**
 * @param {{ asks: AskRow[], picksByPlayId: Map<string, PickRow[]>, plays: PlayView[], questions: QuestionView[] }} props
 * @returns {CurrentQuestion | undefined}
 */
function findCurrentQuestion({ asks, picksByPlayId, plays, questions }) {
  const current = findLatestAsked({ asks, questions });
  if (!current) {
    return undefined;
  }
  const choiceIds = new Set(
    current.question.Choice.map(({ id }) => String(id))
  );
  const unanswered = !plays.every((play) => {
    const picks = picksByPlayId.get(String(play.id)) || [];
    return picks.some((pick) => choiceIds.has(String(pick.choiceId)));
  });
  return { ...current, unanswered };
}

/**
 * The active question is the one whose latest Ask has the greatest createdAt
 * (ties go to the later question/ask, matching lodash orderBy(...).at(-1)).
 *
 * @param {{ asks: AskRow[], questions: QuestionView[] }} props
 * @returns {{ ask: AskRow, question: QuestionView } | undefined}
 */
function findLatestAsked({ asks, questions }) {
  /** @type {{ ask: AskRow, question: QuestionView } | undefined} */
  let current;
  for (const question of questions) {
    /** @type {AskRow | undefined} */
    let latest;
    for (const ask of asks) {
      if (ask.questionId != question.id) continue;
      if (!latest || ask.createdAt >= latest.createdAt) {
        latest = ask;
      }
    }
    if (!latest) continue;
    if (!current || latest.createdAt >= current.ask.createdAt) {
      current = { ask: latest, question };
    }
  }
  return current;
}

/**
 * @template T
 * @param {T[]} rows
 * @param {(row: T) => string | number | undefined} key
 * @returns {Map<string, T[]>}
 */
function groupBy(rows, key) {
  /** @type {Map<string, T[]>} */
  const map = new Map();
  for (const row of rows) {
    const value = key(row);
    if (value == undefined) continue;
    const id = String(value);
    const list = map.get(id);
    if (list) {
      list.push(row);
    } else {
      map.set(id, [row]);
    }
  }
  return map;
}

/**
 * @template T
 * @param {T[]} rows
 * @param {(row: T) => string | number | undefined} key
 * @returns {Map<string, T>}
 */
function indexBy(rows, key) {
  /** @type {Map<string, T>} */
  const map = new Map();
  for (const row of rows) {
    const value = key(row);
    if (value == undefined) continue;
    const id = String(value);
    if (!map.has(id)) {
      map.set(id, row);
    }
  }
  return map;
}

/**
 * Computes every play's score with the same formula dbSelect has always used,
 * but with id maps instead of nested `.find()` scans.
 *
 * @param {{ asks: AskRow[], choices: ChoiceRow[], picks: PickRow[], plays: { id: string }[], questions: QuestionRow[] }} props
 * @returns {Map<string, Score>}
 */
function scorePlays({ asks, choices, picks, plays, questions }) {
  const questionById = indexBy(questions, ({ id }) => id);
  const choiceById = indexBy(choices, ({ id }) => id);
  const picksByPlayId = groupBy(picks, ({ playId }) => playId);
  /** @type {Map<string, Score>} */
  const scores = new Map();
  for (const play of plays) {
    const playPicks = picksByPlayId.get(String(play.id)) || [];
    /** @type {Map<string, PickRow>} */
    const pickByQuestionId = new Map();
    for (const pick of playPicks) {
      const questionId = choiceById.get(String(pick.choiceId))?.questionId;
      if (questionId == undefined || !questionById.has(String(questionId))) {
        continue;
      }
      const id = String(questionId);
      if (!pickByQuestionId.has(id)) {
        pickByQuestionId.set(id, pick);
      }
    }
    let streak = 0;
    let sum = 0;
    for (const ask of asks) {
      const question = questionById.get(String(ask.questionId));
      const pick = question
        ? pickByQuestionId.get(String(question.id))
        : undefined;
      const correct = !!(
        pick && choiceById.get(String(pick.choiceId))?.correct
      );
      const plus =
        question && pick && correct
          ? Math.floor(
              (0.5 +
                0.5 * (1 - (pick.createdAt - ask.createdAt) / question.time)) *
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
      streak = plus ? streak + 1 : 0;
      sum = sum + plus;
    }
    scores.set(String(play.id), { streak, sum });
  }
  return scores;
}

// ---------------------------------------------------------------------------
// Live game snapshot cache shared by host GET, play GET and all SSE clients.
// ---------------------------------------------------------------------------

/** @type {Map<string, HostSnapshot>} */
const hostSnapshots = new Map();
/** @type {Map<string, number>} */
const playPins = new Map();

db.subscribe(() => {
  hostSnapshots.clear();
  playPins.clear();
});

/**
 * Home page GET payload: quiz cards plus the optional continue-play entry.
 *
 * @param {string | undefined} playId
 */
export function homeResponse(playId) {
  const now = Date.now();
  const quizRows = db.Quiz.select();
  const imageIds = [
    ...new Set(
      quizRows
        .flatMap(({ coverId, themeId }) => [coverId, themeId])
        .filter((imageId) => imageId != undefined)
        .map(String)
    )
  ];
  const images = imageIds.length ? db.Image.select({ id: imageIds }) : [];
  const imageById = indexBy(images, ({ id }) => id);
  const Quiz = quizRows.map((quiz) => ({
    cover: imageById.get(String(quiz.coverId)),
    createdAt: quiz.createdAt,
    creatorUsername: quiz.creatorUsername,
    id: quiz.id,
    slug: quiz.slug,
    theme: imageById.get(String(quiz.themeId)),
    title: quiz.title
  }));
  /** @type {{ id: string, title: string } | undefined} */
  let play;
  if (playId) {
    const playRow = selectPlayById(playId);
    if (playRow && playRow.createdAt >= now - 60 * 60e3) {
      const host = selectHostByPin(playRow.hostPin);
      const quiz = host ? selectQuizById(host.quizId) : undefined;
      if (quiz) {
        play = { id: playRow.id, title: quiz.title };
      }
    }
  }
  return {
    images,
    play,
    // Empty list; keeps the Play table in the SSE output schema because
    // evikit's schema walker does not descend into optional(play).
    plays: [],
    Quiz
  };
}

/**
 * Host page GET payload (slim, cached snapshot, no pick history).
 *
 * @param {number} pin
 */
export function hostGameResponse(pin) {
  const snapshot = hostSnapshot(pin);
  if (!snapshot) return undefined;
  const now = Date.now();
  return {
    host: {
      ...snapshot.host,
      Ask: liveAsks(snapshot),
      Play: snapshot.plays.map((play) => ({
        id: play.id,
        Pick: [],
        score: play.score,
        user: liveUser(play.user),
        userId: play.userId
      })),
      question: questionView(snapshot, now)
    },
    quiz: liveQuiz(snapshot),
    unasked: unaskedQuestions(snapshot)
  };
}

/**
 * Play page GET payload: the leaderboard, the player's own picks for the
 * active question and the player's user row.
 *
 * @param {string} playId
 */
export function playGameResponse(playId) {
  const key = String(playId);
  let pin = playPins.get(key);
  if (pin == undefined) {
    const play = selectPlayById(playId);
    if (!play) return undefined;
    pin = play.hostPin;
    playPins.set(key, pin);
  }
  const snapshot = hostSnapshot(pin);
  if (!snapshot) return undefined;
  const own = snapshot.plays.find(({ id }) => id == playId);
  if (!own) return undefined;
  const now = Date.now();
  const question = questionView(snapshot, now);
  const ownChoiceIds = new Set(
    (question?.Choice || []).map(({ id }) => String(id))
  );
  const ownPicks = ownChoiceIds.size
    ? own.Pick.filter((pick) => ownChoiceIds.has(String(pick.choiceId)))
    : [];
  return {
    host: {
      ...snapshot.host,
      Ask: liveAsks(snapshot),
      Play: snapshot.plays.map((play) => ({
        id: play.id,
        Pick: play.id == own.id ? ownPicks : [],
        score: play.score,
        user: liveUser(play.user),
        userId: play.userId
      })),
      question
    },
    quiz: liveQuiz(snapshot),
    unasked: unaskedQuestions(snapshot),
    user: liveUser(own.user)
  };
}

/**
 * @param {number} pin
 * @returns {HostSnapshot | undefined}
 */
function hostSnapshot(pin) {
  const key = String(pin);
  let snapshot = hostSnapshots.get(key);
  if (!snapshot) {
    snapshot = loadHostSnapshot(pin);
    if (snapshot) hostSnapshots.set(key, snapshot);
  }
  return snapshot;
}

/** @param {HostSnapshot} snapshot */
function liveAsks(snapshot) {
  return snapshot.current ? [snapshot.current.ask] : [];
}

/**
 * @param {HostSnapshot} snapshot
 */
function liveQuiz(snapshot) {
  return {
    id: snapshot.quiz.id,
    Question: snapshot.questions.map(({ id, priority }) => ({
      Choice: [],
      id,
      image: [],
      priority
    })),
    slug: snapshot.quiz.slug,
    theme: snapshot.imageById.get(String(snapshot.quiz.themeId)),
    title: snapshot.quiz.title
  };
}

/** @param {UserRow} user */
function liveUser(user) {
  return {
    emoji: user.emoji,
    id: user.id,
    name: user.name,
    nick: user.nick
  };
}

/**
 * @param {number} pin
 * @returns {HostSnapshot | undefined}
 */
function loadHostSnapshot(pin) {
  const host = selectHostByPin(pin);
  if (!host) return undefined;
  const quiz = selectQuizById(host.quizId);
  if (!quiz) return undefined;
  const questions = db.Question.select({ quizId: quiz.id });
  const questionIds = questions.map(({ id }) => id);
  const choices = questionIds.length
    ? db.Choice.select({ questionId: questionIds })
    : [];
  const asks = db.Ask.select({ hostPin: host.pin });
  const playRows = db.Play.select({ hostPin: host.pin });
  const playIds = playRows.map(({ id }) => id);
  const picks = playIds.length ? db.Pick.select({ playId: playIds }) : [];
  const userIds = playRows.map(({ userId }) => userId);
  const users = userIds.length ? db.User.select({ id: userIds }) : [];
  const imageIds = [
    ...new Set(
      [quiz.coverId, quiz.themeId, ...questions.map(({ imageId }) => imageId)]
        .filter((imageId) => imageId != undefined)
        .map(String)
    )
  ];
  const images = imageIds.length ? db.Image.select({ id: imageIds }) : [];

  const imageById = indexBy(images, ({ id }) => id);
  const userById = indexBy(users, ({ id }) => id);
  const choicesByQuestionId = groupBy(choices, ({ questionId }) => questionId);
  const picksByPlayId = groupBy(picks, ({ playId }) => playId);
  const scores = scorePlays({
    asks,
    choices,
    picks,
    plays: playRows,
    questions
  });
  /** @type {QuestionView[]} */
  const questionViews = questions.map((question) => ({
    ...question,
    Choice: choicesByQuestionId.get(String(question.id)) || [],
    image: imageById.get(String(question.imageId))
  }));
  const plays = playRows
    .map((play) => {
      const user = userById.get(String(play.userId));
      ok(user);
      return {
        ...play,
        Pick: picksByPlayId.get(String(play.id)) || [],
        score: scores.get(String(play.id)) || { streak: 0, sum: 0 },
        user
      };
    })
    .sort((a, b) => b.score.sum - a.score.sum);
  const current = findCurrentQuestion({
    asks,
    picksByPlayId,
    plays,
    questions: questionViews
  });
  return {
    asks,
    current,
    host,
    imageById,
    plays,
    questions,
    quiz
  };
}

/**
 * @param {HostSnapshot} snapshot
 * @param {number} now
 * @returns {QuestionView & { expired: boolean, unanswered: boolean } | undefined}
 */
function questionView(snapshot, now) {
  const { current } = snapshot;
  if (!current) return undefined;
  return {
    ...current.question,
    expired: current.ask.createdAt <= now - current.question.time,
    unanswered: current.unanswered
  };
}

/**
 * @param {HostSnapshot} snapshot
 */
function unaskedQuestions(snapshot) {
  const asked = new Set(
    snapshot.asks.map(({ questionId }) => String(questionId))
  );
  return snapshot.questions
    .filter(({ id }) => !asked.has(String(id)))
    .map(({ id, priority }) => ({ Choice: [], id, image: [], priority }));
}

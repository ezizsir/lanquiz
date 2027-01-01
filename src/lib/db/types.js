import {
  array,
  boolean,
  number,
  object,
  optional,
  picklist,
  string
} from "valibot";

import * as schema from "./schema.js";

export const dbSelectQuestion = object({
  ...schema.Question.entries,
  Choice: array(schema.Choice),
  image: optional(schema.Image)
});

export const dbSelectHost = object({
  ...schema.Host.entries,
  Ask: array(schema.Ask),
  Play: array(
    object({
      ...schema.Play.entries,
      Pick: array(schema.Pick),
      score: object({ streak: number(), sum: number() }),
      user: schema.User
    })
  ),
  question: optional(
    object({
      ...dbSelectQuestion.entries,
      expired: boolean(),
      unanswered: boolean()
    })
  )
});

export const dbSelectQuiz = object({
  ...schema.Quiz.entries,
  cover: optional(schema.Image),
  Host: array(dbSelectHost),
  Question: array(dbSelectQuestion),
  theme: optional(schema.Image)
});

export const dbSelectUser = schema.User;

export const dbSelectNow = number();

// Slim schemas for the hot live-game GET endpoints. Every table that can
// change what the host or player page renders must still contribute at least
// one schema column object here: evikit derives SSE subscriptions from the
// output schema (see TablesInOutput in evikit/server.js).

/** User fields rendered by the host leaderboard and the play page. */
export const dbSelectLiveUser = object({
  emoji: schema.User.entries.emoji,
  id: schema.User.entries.id,
  name: schema.User.entries.name,
  nick: schema.User.entries.nick
});

export const dbSelectLivePlay = object({
  id: schema.Play.entries.id,
  Pick: array(schema.Pick),
  score: object({ streak: number(), sum: number() }),
  user: dbSelectLiveUser,
  userId: schema.Play.entries.userId
});

export const dbSelectLiveQuestion = object({
  ...dbSelectQuestion.entries,
  expired: boolean(),
  unanswered: boolean()
});

export const dbSelectLiveHost = object({
  ...schema.Host.entries,
  Ask: array(schema.Ask),
  Play: array(dbSelectLivePlay),
  question: optional(dbSelectLiveQuestion)
});

/**
 * A question stub is enough for `unasked.length` and `quiz.Question.length`.
 * The empty Choice/image arrays only exist to keep the Choice and Image
 * tables in evikit's SSE table set: its schema walker does not recurse into
 * optional(question), and `Choice`/`image` there would otherwise vanish from
 * the output schema and stop pushing updates.
 */
export const dbSelectQuestionStub = object({
  Choice: array(schema.Choice),
  id: schema.Question.entries.id,
  image: array(schema.Image),
  priority: schema.Question.entries.priority
});

export const dbSelectLiveQuiz = object({
  id: schema.Quiz.entries.id,
  Question: array(dbSelectQuestionStub),
  slug: schema.Quiz.entries.slug,
  theme: optional(schema.Image),
  title: schema.Quiz.entries.title
});

/** Home page quiz card: no hosts, plays, picks, questions or choices. */
export const dbSelectQuizCard = object({
  cover: optional(schema.Image),
  createdAt: schema.Quiz.entries.createdAt,
  creatorUsername: schema.Quiz.entries.creatorUsername,
  id: schema.Quiz.entries.id,
  slug: schema.Quiz.entries.slug,
  theme: optional(schema.Image),
  title: schema.Quiz.entries.title
});

export const dbSelectPlayRef = object({
  id: schema.Play.entries.id,
  title: string()
});

/**
 * Per-question host review: one row per play and one row per choice of the
 * active question. Lives at the top level of the host GET payload.
 */
export const dbSelectHostReview = object({
  choices: array(
    object({
      choiceId: string(),
      correct: boolean(),
      count: number()
    })
  ),
  players: array(
    object({
      choiceId: optional(string()),
      playId: string(),
      status: picklist(["correct", "wrong", "none"])
    })
  ),
  questionId: string()
});

/** One player's result for one asked question. */
export const dbSelectAnswerStatus = object({
  choiceId: optional(string()),
  questionId: string(),
  status: picklist(["correct", "wrong", "none"])
});

export const dbSelectHostStatsQuestion = object({
  accuracy: number(),
  answered: number(),
  asked: boolean(),
  choices: array(
    object({
      answer: string(),
      choiceId: string(),
      correct: boolean(),
      count: number()
    })
  ),
  correct: number(),
  index: number(),
  noAnswer: number(),
  question: string(),
  questionId: string(),
  time: number(),
  wrong: number()
});

export const dbSelectHostStatsPlayer = object({
  accuracy: number(),
  answered: number(),
  answers: array(dbSelectAnswerStatus),
  correct: number(),
  noAnswer: number(),
  playId: string(),
  rank: number(),
  score: object({ streak: number(), sum: number() }),
  userId: string(),
  wrong: number()
});

/**
 * End-of-quiz statistics: present at the top level of the host GET payload
 * only once the quiz is finished.
 */
export const dbSelectHostStats = object({
  askedQuestions: number(),
  averageAccuracy: number(),
  averageScore: number(),
  correctPicks: number(),
  players: array(dbSelectHostStatsPlayer),
  questions: array(dbSelectHostStatsQuestion),
  totalPicks: number(),
  totalPlayers: number(),
  totalQuestions: number()
});

/** Details/editor page: full quiz with questions, choices and images. */
export const dbSelectQuizDetails = object({
  ...schema.Quiz.entries,
  cover: optional(schema.Image),
  images: array(schema.Image),
  Question: array(dbSelectQuestion),
  theme: optional(schema.Image)
});

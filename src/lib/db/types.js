import { array, boolean, number, object, optional } from "valibot";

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

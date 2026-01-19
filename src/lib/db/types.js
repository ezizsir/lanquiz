import { createSelectSchema } from "drizzle-valibot";
import { array, boolean, nullable, number, object, optional } from "valibot";

import * as schema from "./schema.js";

export const dbSelectQuestion = object({
  ...createSelectSchema(schema.Question).entries,
  Choice: array(createSelectSchema(schema.Choice)),
  Image: nullable(createSelectSchema(schema.Image))
});

export const dbSelectHost = object({
  ...createSelectSchema(schema.Host).entries,
  Ask: array(createSelectSchema(schema.Ask)),
  Play: array(
    object({
      ...createSelectSchema(schema.Play).entries,
      Pick: array(createSelectSchema(schema.Pick)),
      score: object({ streak: number(), sum: number() }),
      user: createSelectSchema(schema.User)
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
  ...createSelectSchema(schema.Quiz).entries,
  cover: nullable(createSelectSchema(schema.Image)),
  Host: array(dbSelectHost),
  Question: array(dbSelectQuestion),
  theme: nullable(createSelectSchema(schema.Image))
});

export const dbSelectUser = createSelectSchema(schema.User);

export const dbSelectNow = number();

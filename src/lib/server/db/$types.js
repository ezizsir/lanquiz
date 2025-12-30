import { createSelectSchema } from "drizzle-valibot";
import { array, boolean, nullable, number, object, optional } from "valibot";

import * as schema from "./schema.js";

export const dbSelectQuestion = object({
  ...createSelectSchema(schema.QuestionTable).entries,
  Choice: array(createSelectSchema(schema.ChoiceTable)),
  Image: nullable(createSelectSchema(schema.ImageTable))
});

export const dbSelectHost = object({
  ...createSelectSchema(schema.HostTable).entries,
  Ask: array(createSelectSchema(schema.AskTable)),
  Play: array(
    object({
      ...createSelectSchema(schema.PlayTable).entries,
      Pick: array(createSelectSchema(schema.PickTable)),
      score: object({ streak: number(), sum: number() }),
      user: createSelectSchema(schema.UserTable)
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
  ...createSelectSchema(schema.QuizTable).entries,
  cover: nullable(createSelectSchema(schema.ImageTable)),
  Host: array(dbSelectHost),
  Question: array(dbSelectQuestion),
  theme: nullable(createSelectSchema(schema.ImageTable))
});

export const dbSelectUser = createSelectSchema(schema.UserTable);

export const dbSelectNow = number();

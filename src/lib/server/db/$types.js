import { createSelectSchema } from "drizzle-zod";
import { array, boolean, number, object } from "zod";

import * as schema from "./schema.js";

export const dbSelectQuestion = object({
  ...createSelectSchema(schema.QuestionTable).shape,
  Choice: array(createSelectSchema(schema.ChoiceTable)),
  Image: createSelectSchema(schema.ImageTable).nullish()
});

export const dbSelectHost = object({
  ...createSelectSchema(schema.HostTable).shape,
  Ask: array(createSelectSchema(schema.AskTable)),
  Play: array(
    object({
      ...createSelectSchema(schema.PlayTable).shape,
      Pick: array(createSelectSchema(schema.PickTable)),
      score: number(),
      user: createSelectSchema(schema.UserTable)
    })
  ),
  question: object({
    ...dbSelectQuestion.shape,
    expired: boolean(),
    unanswered: boolean()
  }).optional()
});

export const dbSelectQuiz = object({
  ...createSelectSchema(schema.QuizTable).shape,
  cover: createSelectSchema(schema.ImageTable).nullish(),
  Host: array(dbSelectHost),
  Question: array(dbSelectQuestion),
  theme: createSelectSchema(schema.ImageTable).nullish()
});

export const dbSelectUser = createSelectSchema(schema.UserTable);

export const dbSelectNow = number();

import { array, object, optional, string } from "valibot";

import { dbSelectQuiz } from "../../lib/db/types.js";

export const HomeGetInput = object({
  lang: string(),
  playId: optional(string())
});

export const HomeGetOutput = object({
  play: optional(object({ id: string(), title: string() })),
  Quiz: array(dbSelectQuiz)
});

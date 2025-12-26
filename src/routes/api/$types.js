import { array, object, optional, string } from "valibot";

import { dbSelectQuiz } from "../../lib/server/db/$types.js";

export const apiHomeGetInput = object({
  lang: string(),
  playId: optional(string())
});

export const apiHomeGetOutput = object({
  play: optional(object({ id: string(), title: string() })),
  Quiz: array(dbSelectQuiz)
});

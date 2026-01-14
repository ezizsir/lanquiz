import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz,
  dbSelectUser
} from "../../../../lib/db/types.js";

export const PlayIdGetInput = object({ id: string(), lang: string() });

export const PlayIdGetOutput = object({
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion),
  user: dbSelectUser
});

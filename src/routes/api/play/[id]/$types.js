import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz,
  dbSelectUser
} from "../../../../lib/server/db/$types.js";

export const apiPlayIdGetInput = object({ id: string(), lang: string() });

export const apiPlayIdGetOutput = object({
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion),
  user: dbSelectUser
});

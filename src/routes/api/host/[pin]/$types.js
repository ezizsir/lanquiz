import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz
} from "../../../../lib/server/db/$types.js";

export const apiHostPinGetInput = object({ lang: string(), pin: string() });

export const apiHostPinGetOutput = object({
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion)
});

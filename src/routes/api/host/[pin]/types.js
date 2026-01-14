import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz
} from "../../../../lib/db/types.js";

export const HostPinGetInput = object({ lang: string(), pin: string() });

export const HostPinGetOutput = object({
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion)
});

import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz
} from "../../../../lib/db/types.js";

export const HostPinGet = {
  input: object({ lang: string(), pin: string() }),
  outputs: {
    200: object({
      host: dbSelectHost,
      origin: string(),
      quiz: dbSelectQuiz,
      unasked: array(dbSelectQuestion)
    }),
    404: string()
  }
};

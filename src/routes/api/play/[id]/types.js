import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz,
  dbSelectUser
} from "../../../../lib/db/types.js";

export const PlayIdGet = {
  input: object({ id: string(), lang: string() }),
  outputs: {
    200: object({
      host: dbSelectHost,
      quiz: dbSelectQuiz,
      unasked: array(dbSelectQuestion),
      user: dbSelectUser
    }),
    404: string()
  }
};

import { array, object, string } from "valibot";

import {
  dbSelectLiveHost,
  dbSelectLiveQuiz,
  dbSelectLiveUser,
  dbSelectQuestionStub
} from "../../../../lib/db/types.js";

export const PlayIdGet = {
  input: object({ id: string(), lang: string() }),
  outputs: {
    200: object({
      host: dbSelectLiveHost,
      quiz: dbSelectLiveQuiz,
      unasked: array(dbSelectQuestionStub),
      user: dbSelectLiveUser
    }),
    404: string()
  }
};

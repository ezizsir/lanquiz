import { array, object, string } from "valibot";

import {
  dbSelectLiveHost,
  dbSelectLiveQuiz,
  dbSelectQuestionStub
} from "../../../../lib/db/types.js";

export const HostPinGet = {
  input: object({ lang: string(), pin: string() }),
  outputs: {
    200: object({
      host: dbSelectLiveHost,
      origin: string(),
      quiz: dbSelectLiveQuiz,
      unasked: array(dbSelectQuestionStub)
    }),
    404: string()
  }
};

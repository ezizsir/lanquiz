import { array, object, optional, string } from "valibot";

import {
  dbSelectHostReview,
  dbSelectHostStats,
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
      review: optional(dbSelectHostReview),
      stats: optional(dbSelectHostStats),
      unasked: array(dbSelectQuestionStub)
    }),
    404: string()
  }
};

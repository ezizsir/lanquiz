import { array, object, optional, string } from "valibot";

import { dbSelectQuiz } from "../../lib/db/types.js";

export const HomeGet = {
  input: object({ lang: string(), playId: optional(string()) }),
  outputs: {
    200: object({
      play: optional(object({ id: string(), title: string() })),
      Quiz: array(dbSelectQuiz)
    })
  }
};

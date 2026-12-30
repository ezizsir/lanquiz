import { array, object, optional, string } from "valibot";

import * as schema from "../../lib/db/schema.js";
import { dbSelectPlayRef, dbSelectQuizCard } from "../../lib/db/types.js";

export const HomeGet = {
  input: object({ lang: string(), playId: optional(string()) }),
  outputs: {
    200: object({
      // Quiz cover/theme rows; also keeps Image in the SSE table set.
      images: array(schema.Image),
      play: optional(dbSelectPlayRef),
      // Empty list; keeps Play in the SSE table set for optional(play).
      plays: array(dbSelectPlayRef),
      Quiz: array(dbSelectQuizCard)
    })
  }
};

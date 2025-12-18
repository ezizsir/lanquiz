import { createSelectSchema } from "drizzle-valibot";
import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz
} from "../../../../lib/server/db/$types.js";
import { ContentTable } from "../../../../lib/server/db/schema.js";

export const apiHostPinGetInput = object({ lang: string(), pin: string() });

export const apiHostPinGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion)
});

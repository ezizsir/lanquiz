import { createSelectSchema } from "drizzle-zod";
import { array, object, string } from "zod";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz,
} from "../../../../lib/server/db/$types.js";
import { ContentTable } from "../../../../lib/server/db/schema.js";

export const apiHostPinGetInput = object({ lang: string(), pin: string() });

export const apiHostPinGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion),
});

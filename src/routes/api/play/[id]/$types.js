import { createSelectSchema } from "drizzle-valibot";
import { array, object, string } from "valibot";

import {
  dbSelectHost,
  dbSelectQuestion,
  dbSelectQuiz,
  dbSelectUser
} from "../../../../lib/server/db/$types.js";
import { ContentTable } from "../../../../lib/server/db/schema.js";

export const apiPlayIdGetInput = object({ id: string(), lang: string() });

export const apiPlayIdGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  host: dbSelectHost,
  quiz: dbSelectQuiz,
  unasked: array(dbSelectQuestion),
  user: dbSelectUser
});

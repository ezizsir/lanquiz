import { createSelectSchema } from "drizzle-zod";
import { array, object, string } from "zod";

import { dbSelectQuiz } from "../../lib/server/db/$types.js";
import { ContentTable } from "../../lib/server/db/schema.js";

export const apiGetInput = object({ lang: string() });

export const apiGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  Quiz: array(dbSelectQuiz)
});

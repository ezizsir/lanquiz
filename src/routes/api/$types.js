import { createSelectSchema } from "drizzle-valibot";
import { array, object, string } from "valibot";

import { dbSelectQuiz } from "../../lib/server/db/$types.js";
import { ContentTable } from "../../lib/server/db/schema.js";

export const apiHomeGetInput = object({ lang: string() });

export const apiHomeGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  Quiz: array(dbSelectQuiz)
});

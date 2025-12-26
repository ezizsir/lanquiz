import { createSelectSchema } from "drizzle-valibot";
import { array, object, optional, string } from "valibot";

import { dbSelectQuiz } from "../../lib/server/db/$types.js";
import { ContentTable } from "../../lib/server/db/schema.js";

export const apiHomeGetInput = object({
  lang: string(),
  playId: optional(string())
});

export const apiHomeGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  play: optional(object({ id: string(), title: string() })),
  Quiz: array(dbSelectQuiz)
});

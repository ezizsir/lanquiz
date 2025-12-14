import { createSelectSchema } from "drizzle-zod";
import { array, object, string } from "zod";

import { dbSelectQuiz } from "../../../../../lib/server/db/$types.js";
import { ContentTable } from "../../../../../lib/server/db/schema.js";

export const apiDetailsSlugIdGetInput = object({
  id: string(),
  lang: string(),
  slug: string(),
});

export const apiDetailsSlugIdGetOutput = object({
  Content: array(createSelectSchema(ContentTable)),
  params: apiDetailsSlugIdGetInput,
  quiz: dbSelectQuiz,
});

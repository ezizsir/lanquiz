import { object, string } from "valibot";

import { dbSelectQuiz } from "../../../../../lib/server/db/$types.js";

export const apiDetailsSlugIdGetInput = object({
  id: string(),
  lang: string(),
  slug: string()
});

export const apiDetailsSlugIdGetOutput = object({
  params: apiDetailsSlugIdGetInput,
  quiz: dbSelectQuiz
});

export const apiDetailsSlugIdPostInput = object({
  description: string(),
  id: string(),
  lang: string(),
  slug: string(),
  title: string()
});

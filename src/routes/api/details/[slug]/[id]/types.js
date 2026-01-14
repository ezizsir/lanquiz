import { object, string } from "valibot";

import { dbSelectQuiz } from "../../../../../lib/db/types.js";

export const DetailsSlugIdGetInput = object({
  id: string(),
  lang: string(),
  slug: string()
});

export const DetailsSlugIdGetOutput = object({
  params: DetailsSlugIdGetInput,
  quiz: dbSelectQuiz
});

export const DetailsSlugIdPostInput = object({
  description: string(),
  id: string(),
  lang: string(),
  slug: string(),
  title: string()
});

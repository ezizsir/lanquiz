import { object, string } from "valibot";

import { dbSelectQuizDetails } from "../../../../../lib/db/types.js";

export const DetailsSlugIdGet = {
  input: object({ id: string(), lang: string(), slug: string() }),
  outputs: { 200: object({ quiz: dbSelectQuizDetails }), 404: string() }
};

export const DetailsSlugIdPost = {
  input: object({
    description: string(),
    id: string(),
    lang: string(),
    slug: string(),
    title: string()
  }),
  outputs: { 302: string(), 404: string() }
};

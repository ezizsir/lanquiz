import { object, string } from "valibot";

export const DetailsSlugIdDeleteInput = object({
  id: string(),
  lang: string(),
  slug: string()
});

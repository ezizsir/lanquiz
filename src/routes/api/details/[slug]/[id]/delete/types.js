import { object, string } from "valibot";

export const apiDetailsSlugIdDeleteInput = object({
  id: string(),
  lang: string(),
  slug: string()
});

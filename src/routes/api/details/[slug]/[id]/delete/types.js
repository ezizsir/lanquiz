import { object, string } from "valibot";

export const DetailsSlugIdDeletePost = {
  input: object({ id: string(), lang: string(), slug: string() }),
  outputs: { 302: string(), 404: string() }
};

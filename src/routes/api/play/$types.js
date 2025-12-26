import { object, optional, string } from "valibot";

export const apiPlayPostInput = object({
  hostPin: string(),
  lang: string(),
  playId: optional(string())
});

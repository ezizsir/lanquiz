import { object, optional, string } from "valibot";

export const PlayPostInput = object({
  hostPin: string(),
  lang: string(),
  playId: optional(string())
});

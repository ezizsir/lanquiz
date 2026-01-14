import { object, optional, string } from "valibot";

export const PlayIdUserPostInput = object({
  id: string(),
  lang: string(),
  name: optional(string()),
  nick: optional(string())
});

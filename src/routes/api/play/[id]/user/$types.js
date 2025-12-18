import { object, optional, string } from "valibot";

export const apiPlayIdUserPostInput = object({
  id: string(),
  lang: string(),
  name: optional(string()),
  nick: optional(string())
});

export const apiPlayIdUserPostOutput = object({ location: string() });

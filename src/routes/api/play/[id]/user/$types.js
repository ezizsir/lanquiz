import { object, string } from "zod";

export const apiPlayIdUserPostInput = object({
  id: string(),
  lang: string(),
  name: string().optional(),
  nick: string().optional(),
});

export const apiPlayIdUserPostOutput = object({ location: string() });

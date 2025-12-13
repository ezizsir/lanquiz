import { object, string } from "zod";

export const apiPlayIdPickPostInput = object({
  choiceId: string(),
  id: string(),
  lang: string(),
});

export const apiPlayIdPickPostOutput = object({ location: string() });

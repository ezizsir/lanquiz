import { object, string } from "valibot";

export const apiPlayIdPickPostInput = object({
  choiceId: string(),
  id: string(),
  lang: string()
});

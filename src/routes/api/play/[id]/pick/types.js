import { object, string } from "valibot";

export const PlayIdPickPostInput = object({
  choiceId: string(),
  id: string(),
  lang: string()
});

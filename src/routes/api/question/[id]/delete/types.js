import { object, string } from "valibot";

export const apiQuestionIdDeleteInput = object({
  id: string(),
  lang: string()
});

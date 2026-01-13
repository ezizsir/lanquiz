import { object, string } from "valibot";

export const apiQuestionIdAfterInput = object({
  after: string(),
  id: string(),
  lang: string()
});

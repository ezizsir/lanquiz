import { object, string } from "valibot";

export const QuestionIdAfterInput = object({
  after: string(),
  id: string(),
  lang: string()
});

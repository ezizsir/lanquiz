import { object, string } from "valibot";

export const QuestionIdDeleteInput = object({
  id: string(),
  lang: string()
});

import { object, string } from "valibot";

export const apiQuestionPostInput = object({
  lang: string(),
  quizId: string()
});

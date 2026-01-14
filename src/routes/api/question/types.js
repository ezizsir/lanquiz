import { object, string } from "valibot";

export const QuestionPostInput = object({
  lang: string(),
  quizId: string()
});

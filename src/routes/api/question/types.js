import { object, string } from "valibot";

export const QuestionPost = {
  input: object({ lang: string(), quizId: string() }),
  outputs: { 302: string(), 400: string() }
};

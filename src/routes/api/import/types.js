import { object, string } from "valibot";

export const ImportPost = {
  input: object({
    creatorUsername: string(),
    lang: string(),
    quizId: string(),
    title: string()
  }),
  outputs: { 302: string(), 400: string() }
};

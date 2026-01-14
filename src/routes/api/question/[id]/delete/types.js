import { object, string } from "valibot";

export const QuestionIdDeletePost = {
  input: object({ id: string(), lang: string() }),
  outputs: { 302: string(), 404: string() }
};

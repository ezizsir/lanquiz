import { object, string } from "valibot";

export const QuestionIdAfterPost = {
  input: object({ after: string(), id: string(), lang: string() }),
  outputs: { 302: string(), 404: string() }
};

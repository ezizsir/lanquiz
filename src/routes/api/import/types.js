import { object, string } from "valibot";

export const ImportPostInput = object({
  creatorUsername: string(),
  lang: string(),
  quizId: string(),
  title: string()
});

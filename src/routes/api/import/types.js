import { object, string } from "valibot";

export const apiImportPostInput = object({
  creatorUsername: string(),
  lang: string(),
  quizId: string(),
  title: string()
});

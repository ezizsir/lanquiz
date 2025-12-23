import { object, string } from "valibot";

export const apiImportPostInput = object({
  author: string(),
  lang: string(),
  quizId: string(),
  search: string()
});

export const apiImportPostOutput = object({ location: string() });

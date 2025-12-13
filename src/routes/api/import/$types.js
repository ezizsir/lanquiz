import { object, string } from "zod";

export const apiImportInput = object({
  author: string(),
  lang: string(),
  quizId: string(),
  search: string(),
});

export const apiImportOutput = object({ location: string() });

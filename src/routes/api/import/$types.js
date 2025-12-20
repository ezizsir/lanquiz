import { object, string } from "valibot";

export const apiImportGetInput = object({ lang: string() });

export const apiImportGetOutput = object({});

export const apiImportPostInput = object({
  author: string(),
  lang: string(),
  quizId: string(),
  search: string()
});

export const apiImportPostOutput = object({ location: string() });

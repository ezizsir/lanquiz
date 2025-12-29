import { array, digits, object, optional, pipe, string, union } from "valibot";

export const apiQuestionIdInput = object({
  "answer[]": union([string(), array(string())]),
  "correct[]": optional(union([string(), array(string())])),
  id: string(),
  lang: string(),
  question: string(),
  time: pipe(string(), digits())
});

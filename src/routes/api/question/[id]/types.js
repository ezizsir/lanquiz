import { digits, object, optional, pipe, record, string, union } from "valibot";

export const QuestionIdPost = {
  input: object({
    answer: union([string(), record(string(), string())]),
    correct: optional(union([string(), record(string(), string())])),
    id: string(),
    lang: string(),
    question: string(),
    time: pipe(string(), digits())
  }),
  outputs: { 302: string(), 404: string() }
};

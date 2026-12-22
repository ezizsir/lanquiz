import { digits, object, optional, pipe, record, string, union } from "valibot";

import { optionalFile } from "../../../../lib/optional-file.js";

export const QuestionIdPost = {
  input: object({
    answer: union([string(), record(string(), string())]),
    correct: optional(union([string(), record(string(), string())])),
    id: string(),
    image: optionalFile(),
    imageAlt: optional(string()),
    lang: string(),
    question: string(),
    removeImage: optional(string()),
    time: pipe(string(), digits())
  }),
  outputs: { 302: string(), 400: string(), 404: string() }
};

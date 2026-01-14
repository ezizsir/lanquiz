import { object, pipe, regex, string, trim } from "valibot";

export const CreatePostInput = object({
  creatorUsername: pipe(string(), trim(), regex(/^[A-Za-z][A-Za-z0-9]+$/)),
  description: pipe(string(), trim()),
  lang: string(),
  title: pipe(string(), trim())
});

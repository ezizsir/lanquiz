import { object, optional, string } from "valibot";

export const PlayIdUserPost = {
  input: object({
    id: string(),
    lang: string(),
    name: optional(string()),
    nick: optional(string())
  }),
  outputs: { 302: string(), 400: string() }
};

import { object, optional, string } from "valibot";

export const PlayPost = {
  input: object({
    hostPin: string(),
    lang: string(),
    playId: optional(string())
  }),
  outputs: { 302: string(), 400: string() }
};

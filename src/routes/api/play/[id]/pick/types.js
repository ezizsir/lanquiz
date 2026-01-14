import { object, string } from "valibot";

export const PlayIdPickPost = {
  input: object({ choiceId: string(), id: string(), lang: string() }),
  outputs: { 302: string(), 400: string() }
};

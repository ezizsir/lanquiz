import { object, optional, string } from "valibot";

export const JoinPinGet = {
  input: object({ lang: string(), pin: string(), playId: optional(string()) }),
  outputs: { 302: string(), 404: string() }
};

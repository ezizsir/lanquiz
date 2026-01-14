import { object, string } from "valibot";

export const HostPinAskPost = {
  input: object({ lang: string(), pin: string() }),
  outputs: { 302: string(), 400: string() }
};

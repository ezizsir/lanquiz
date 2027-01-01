import { object, string } from "valibot";

export const HostPinKickPost = {
  input: object({ lang: string(), pin: string(), playId: string() }),
  outputs: { 302: string(), 400: string() }
};

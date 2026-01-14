import { object, string } from "valibot";

export const HostPinAskPostInput = object({ lang: string(), pin: string() });

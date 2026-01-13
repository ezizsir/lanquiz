import { object, string } from "valibot";

export const apiHostPinAskPostInput = object({ lang: string(), pin: string() });

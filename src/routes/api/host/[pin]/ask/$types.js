import { object, string } from "zod";

export const apiHostPinAskPostInput = object({ lang: string(), pin: string() });

export const apiHostPinAskPostOutput = object({ location: string() });

import { object, string } from "valibot";

export const apiPlayPostInput = object({ hostPin: string(), lang: string() });

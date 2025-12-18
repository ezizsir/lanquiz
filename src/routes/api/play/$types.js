import { object, string } from "valibot";

export const apiPlayPostInput = object({ hostPin: string(), lang: string() });

export const apiPlayPostOutput = object({
  cookies: object({ playId: string() }),
  location: string()
});

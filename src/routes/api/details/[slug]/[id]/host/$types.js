import { object, string } from "valibot";

export const apiDetailsSlugIdHostPostOutput = object({
  cookies: object({ hostPin: string() }),
  location: string()
});

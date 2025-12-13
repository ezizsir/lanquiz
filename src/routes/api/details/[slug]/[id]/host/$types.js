import { object, string } from "zod";

export const apiDetailsSlugIdHostPostOutput = object({
  cookies: object({ hostPin: string() }),
  location: string(),
});

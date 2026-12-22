import { object, optional, string } from "valibot";

import { optionalFile } from "../../../../lib/optional-file.js";

export const ImportJsonPost = {
  input: object({
    file: optionalFile(),
    json: optional(string()),
    lang: string()
  }),
  outputs: { 302: string(), 400: string() }
};

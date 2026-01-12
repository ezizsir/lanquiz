import acceptLanguage from "accept-language";

import uk from "../../lang/uk.json" with { type: "json" };
import { setMessages } from "./evikit/intl.js";

export function acceptLanguages() {
  acceptLanguage.languages(["en", "uk"]);
  setMessages(async (lang) =>
    lang == "uk"
      ? uk
      : Object.fromEntries(Object.keys(uk).map((key) => [key, key]))
  );
}

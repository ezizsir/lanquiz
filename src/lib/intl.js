import acceptLanguage from "accept-language";
import { createIntl } from "@formatjs/intl";
import { createContext } from "preact";
import { useContext } from "preact/hooks";

import uk from "../../lang/uk.json" with { type: "json" };

acceptLanguage.languages(["en", "uk"]);

/** @param {readonly string[]} langs */
export async function getIntl(langs = []) {
  const lang = acceptLanguage.get(langs.join(", ")) || "en";
  return createIntl({
    locale: lang,
    messages:
      lang == "uk"
        ? uk
        : Object.fromEntries(Object.keys(uk).map((key) => [key, key]))
  });
}

const RawIntl = createContext(
  /** @type {import("@formatjs/intl").IntlShape<string>} */ (
    /** @type {any} */ (undefined)
  )
);

export const RawIntlProvider = RawIntl.Provider;

export function useIntl() {
  return useContext(RawIntl);
}

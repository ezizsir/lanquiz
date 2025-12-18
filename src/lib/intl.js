import { createIntl } from "@formatjs/intl";
import accepts from "accepts";
import { createContext } from "preact";
import { useContext } from "preact/hooks";

import uk from "../../lang/uk.json" with { type: "json" };

/** @param {readonly string[]} langs */
export async function getIntl(langs = []) {
  const lang =
    accepts(
      /** @type {any} */ ({ headers: { "accept-language": langs.join(", ") } })
    ).language(["en", "uk"]) || "en";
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

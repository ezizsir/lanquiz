import { createIntl } from "@formatjs/intl";
import acceptLanguage from "accept-language";
import { createContext } from "preact";
import { useContext } from "preact/hooks";

/** @type {(lang: string) => Promise<Record<string, string>>} */
let messages = () => Promise.resolve({});

/** @param {readonly string[]} langs */
export async function getIntl(langs = []) {
  const lang = acceptLanguage.get(langs.join(", ")) || "en";
  return createIntl({ locale: lang, messages: await messages(lang) });
}

/** @param {typeof messages} xs */
export function setMessages(xs) {
  messages = xs;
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

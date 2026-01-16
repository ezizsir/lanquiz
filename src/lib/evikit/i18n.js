import acceptLanguage from "accept-language";
import i18n from "gettext.js";
import { createContext } from "preact";
import { useContext } from "preact/hooks";

export const Po = {
  /** @type {Record<string, ReturnType<typeof import("gettext-parser").po.parse>>} */
  cache: {},

  /** @param {string} lang */
  async get(lang) {
    if (!Po.cache[lang] && Po.value) {
      Po.cache[lang] = await Po.value(lang);
    }
    const cache = Po.cache[lang];
    if (!cache) {
      throw new Error(lang);
    }
    return cache;
  },

  /** @param {(lang: string) => Promise<ReturnType<typeof import("gettext-parser").po.parse>>} value */
  set(value) {
    Po.value = value;
  },

  /** @type {((lang: string) => Promise<ReturnType<typeof import("gettext-parser").po.parse>>) | undefined} */
  value: undefined
};

/** @param {readonly string[]} langs */
export async function getI18n(...langs) {
  const lang = acceptLanguage.get(langs.join(", ")) || "en";
  if (lang == "en") {
    return i18n({ locale: lang });
  }
  const { headers, translations } = await Po.get(lang);
  return i18n({ locale: lang }).setMessages(
    "messages",
    lang,
    Object.fromEntries(
      Object.values(translations[""] || {}).map(({ msgid, msgstr }) => [
        msgid,
        msgstr.length == 1 ? /** @type {any} */ (msgstr[0]) : msgstr
      ])
    ),
    headers["Plural-Forms"]
  );
}

const RawI18n = createContext(
  /** @type {Awaited<ReturnType<getI18n>>} */ (/** @type {any} */ (undefined))
);

export const RawI18nProvider = RawI18n.Provider;

export function useI18n() {
  return useContext(RawI18n);
}

import uk from "../../lang/uk.json" with { type: "json" };

/** @type {typeof uk} */
const en = /** @type {any} */ (
  Object.fromEntries(Object.keys(uk).map((key) => [key, key]))
);

/** @param {string} lang */
export const hasLang = (lang) => lang == "en" || lang == "uk";

/** @param {string} lang */
export function getLang(lang) {
  /** @type {any} */
  const dictionary = lang == "uk" ? uk : en;
  /** @param {string} english @param {{ [key: string]: any } | undefined} values */
  function t(english, values = undefined) {
    /** @type {string} */
    let phrase = dictionary[english] || english;
    if (values) {
      for (const [name, value] of Object.entries(values)) {
        phrase = phrase.replace(`{${name}}`, value);
      }
    }
    return phrase;
  }
  return t;
}

import { h } from "preact";
import Helmet from "preact-helmet";
import { useRoute } from "preact-iso";

import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  input,
  label,
  p
} from "../../lib/html.js";
import { getLang } from "../../lib/lang.js";

export function ImportPage() {
  const { params } = useRoute();
  const t = getLang(params.lang);
  return div(
    { class: "px-4" },
    h(Helmet, { title: t("Import quiz") }),
    p(
      { class: "mb-4 mt-4" },
      a(
        {
          class: "link link-secondary",
          href: `/${encodeURIComponent(params.lang)}`
        },
        t("Quiz list")
      )
    ),
    h1({ class: "text-4xl" }, t("Import")),
    form(
      {
        action: `/${encodeURIComponent(params.lang)}/api/import`,
        method: "POST"
      },
      fieldset(
        { class: "fieldset" },
        label({ class: "fieldset-legend", for: "quizId" }, t("URL")),
        input({ class: "input", id: "quizId", name: "quizId", type: "url" })
      ),
      p(null, t("or")),
      fieldset(
        { class: "fieldset" },
        label({ class: "fieldset-legend", for: "search" }, t("Search")),
        input({
          class: "input",
          id: "search",
          name: "search",
          placeholder: "unity beginner lesson 11"
        })
      ),
      p(
        { class: "fieldset" },
        label({ class: "fieldset-legend", for: "author" }, t("Author")),
        input({
          class: "input",
          id: "author",
          name: "author",
          placeholder: "nykula"
        })
      ),
      button({ class: "btn btn-primary mt-3" }, t("Import quiz"))
    )
  );
}

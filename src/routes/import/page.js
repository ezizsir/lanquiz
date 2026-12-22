import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  h2,
  input,
  label,
  p,
  textarea,
  useI18n
} from "evikit";
import { useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../../lib/footer.js";

export function ImportPage() {
  const i18n = useI18n();
  useTitle(i18n.gettext("Import quiz"));
  return div(
    { class: "p-4" },
    p(
      { class: "mb-4" },
      a({ class: "link link-secondary", href: `/` }, i18n.gettext("Quiz list"))
    ),
    h1({ class: "text-xl lg:text-4xl" }, i18n.gettext("Import")),
    form(
      { action: "/api/import", method: "POST" },
      fieldset(
        { class: "fieldset" },
        label({ class: "fieldset-legend", for: "quizId" }, i18n.gettext("URL")),
        input({ class: "input", id: "quizId", name: "quizId", type: "url" })
      ),
      p({ class: "pt-2" }, i18n.gettext("or")),
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "title" },
          i18n.gettext("Search")
        ),
        input({
          class: "input",
          id: "title",
          name: "title",
          placeholder: "unitybeginner lesson14"
        })
      ),
      p(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "creatorUsername" },
          i18n.gettext("Author")
        ),
        input({
          class: "input",
          id: "creatorUsername",
          name: "creatorUsername",
          placeholder: "nykula"
        })
      ),
      button({ class: "btn btn-primary mt-4" }, i18n.gettext("Import quiz"))
    ),
    h2({ class: "mt-8 text-lg" }, i18n.gettext("Import from a quiz file")),
    form(
      {
        action: "/api/import/json",
        enctype: "multipart/form-data",
        method: "POST"
      },
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "file" },
          i18n.gettext("Quiz file")
        ),
        input({
          accept: ".json,application/json",
          class: "file-input",
          id: "file",
          name: "file",
          type: "file"
        })
      ),
      p({ class: "pt-2" }, i18n.gettext("or paste JSON")),
      fieldset(
        { class: "fieldset" },
        label({ class: "fieldset-legend", for: "json" }, i18n.gettext("JSON")),
        textarea({
          class: "textarea w-full",
          id: "json",
          name: "json",
          placeholder: "{ ... }",
          rows: 6
        })
      ),
      button({ class: "btn btn-primary mt-4" }, i18n.gettext("Import quiz"))
    ),
    h(Footer, null)
  );
}

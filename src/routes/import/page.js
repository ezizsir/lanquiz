import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  h2,
  header,
  input,
  label,
  main,
  p,
  section,
  span,
  textarea,
  useI18n
} from "evikit";
import { useMeta, useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../../lib/footer.js";

export function ImportPage() {
  const i18n = useI18n();
  useTitle(i18n.gettext("Import quiz") + " — Lanquiz");
  useMeta({
    content:
      "Import a classroom quiz into Lanquiz from a JSON file, a pasted JSON quiz definition or a Kahoot link — ready to host over local Wi-Fi with no internet connection.",
    name: "description"
  });
  useMeta({
    content:
      "import quiz, JSON quiz file, quiz importer, Kahoot import, classroom quiz, Lanquiz",
    name: "keywords"
  });
  return div(
    { class: "shell" },
    header(
      { class: "topbar" },
      a(
        { class: "brand", href: "/" },
        span({ "aria-hidden": "true", class: "brand-mark" }),
        "Lanquiz"
      ),
      a({ class: "back-link", href: `/` }, i18n.gettext("Quiz list"))
    ),
    main(
      { class: "flex-1" },
      header(
        { class: "page-head" },
        h1({ class: "page-title" }, i18n.gettext("Import"))
      ),
      div(
        { class: "import-grid" },
        form(
          {
            action: "/api/import",
            class: "paper form-stack p-5 sm:p-6",
            method: "POST"
          },
          fieldset(
            { class: "fieldset" },
            label(
              { class: "fieldset-legend", for: "quizId" },
              i18n.gettext("URL")
            ),
            input({
              class: "input w-full",
              id: "quizId",
              name: "quizId",
              type: "url"
            })
          ),
          p({ class: "or-rule" }, i18n.gettext("or")),
          fieldset(
            { class: "fieldset" },
            label(
              { class: "fieldset-legend", for: "title" },
              i18n.gettext("Search")
            ),
            input({
              class: "input w-full",
              id: "title",
              name: "title",
              placeholder: "unitybeginner lesson14"
            })
          ),
          fieldset(
            { class: "fieldset" },
            label(
              { class: "fieldset-legend", for: "creatorUsername" },
              i18n.gettext("Author")
            ),
            input({
              class: "input w-full",
              id: "creatorUsername",
              name: "creatorUsername",
              placeholder: "nykula"
            })
          ),
          p(
            { class: "form-actions" },
            button({ class: "btn btn-primary" }, i18n.gettext("Import quiz"))
          )
        ),
        section(
          { class: "paper p-5 sm:p-6" },
          h2(
            { class: "section-title" },
            i18n.gettext("Import from a quiz file")
          ),
          form(
            {
              action: "/api/import/json",
              class: "form-stack mt-4",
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
                class: "file-input w-full",
                id: "file",
                name: "file",
                type: "file"
              })
            ),
            p({ class: "or-rule" }, i18n.gettext("or paste JSON")),
            fieldset(
              { class: "fieldset" },
              label(
                { class: "fieldset-legend", for: "json" },
                i18n.gettext("JSON")
              ),
              textarea({
                class: "textarea font-mono text-sm w-full",
                id: "json",
                name: "json",
                placeholder: "{ ... }",
                rows: 6
              })
            ),
            p(
              { class: "form-actions" },
              button({ class: "btn btn-primary" }, i18n.gettext("Import quiz"))
            )
          )
        )
      )
    ),
    h(Footer, null)
  );
}

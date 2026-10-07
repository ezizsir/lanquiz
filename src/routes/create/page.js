import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  input,
  label,
  p,
  useI18n
} from "evikit";
import { useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../../lib/footer.js";

export function CreatePage() {
  const i18n = useI18n();
  useTitle(i18n.gettext("Create quiz"));
  return div(
    { class: "p-4" },
    p(
      { class: "mb-4" },
      a({ class: "link link-secondary", href: `/` }, i18n.gettext("Quiz list"))
    ),
    h1({ class: "text-xl lg:text-4xl" }, i18n.gettext("Create")),
    form(
      { action: "/api/create", method: "POST" },
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "title" },
          i18n.gettext("Title")
        ),
        input({
          class: "input",
          id: "title",
          name: "title",
          placeholder: i18n.gettext("IT Start Lesson 4 EN"),
          required: true
        })
      ),
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "description" },
          i18n.gettext("Description")
        ),
        input({
          class: "input",
          id: "description",
          name: "description",
          placeholder: i18n.gettext("Cybersecurity basics")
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
          pattern: "[A-Za-z][A-Za-z0-9]+",
          placeholder: "nykula",
          required: true
        })
      ),
      button({ class: "btn btn-primary mt-4" }, i18n.gettext("Create quiz"))
    ),
    h(Footer, null)
  );
}

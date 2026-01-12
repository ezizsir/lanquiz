import { useTitle } from "hoofd/preact";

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
} from "../../lib/evikit/html.js";
import { useIntl } from "../../lib/evikit/intl.js";

export function CreatePage() {
  const intl = useIntl();
  useTitle(intl.formatMessage({ id: "Create quiz" }));
  return div(
    { class: "px-4" },
    p(
      { class: "mb-4 mt-4" },
      a(
        { class: "link link-secondary", href: `/` },
        intl.formatMessage({ id: "Quiz list" })
      )
    ),
    h1({ class: "text-4xl" }, intl.formatMessage({ id: "Create" })),
    form(
      { action: "/api/create", method: "POST" },
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "title" },
          intl.formatMessage({ id: "Title" })
        ),
        input({
          class: "input",
          id: "title",
          name: "title",
          placeholder: intl.formatMessage({ id: "IT Start Lesson 4 EN" }),
          required: true
        })
      ),
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "description" },
          intl.formatMessage({ id: "Description" })
        ),
        input({
          class: "input",
          id: "description",
          name: "description",
          placeholder: intl.formatMessage({ id: "Cybersecurity basics" })
        })
      ),
      p(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "creatorUsername" },
          intl.formatMessage({ id: "Author" })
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
      button(
        { class: "btn btn-primary mt-3" },
        intl.formatMessage({ id: "Create quiz" })
      )
    )
  );
}

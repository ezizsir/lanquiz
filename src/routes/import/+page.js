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

export function ImportPage() {
  const intl = useIntl();
  useTitle(intl.formatMessage({ id: "Import quiz" }));
  return div(
    { class: "px-4" },
    p(
      { class: "mb-4 mt-4" },
      a(
        { class: "link link-secondary", href: `/` },
        intl.formatMessage({ id: "Quiz list" })
      )
    ),
    h1({ class: "text-4xl" }, intl.formatMessage({ id: "Import" })),
    form(
      { action: "/api/import", method: "POST" },
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "quizId" },
          intl.formatMessage({ id: "URL" })
        ),
        input({ class: "input", id: "quizId", name: "quizId", type: "url" })
      ),
      p({ class: "pt-2" }, intl.formatMessage({ id: "or" })),
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "title" },
          intl.formatMessage({ id: "Search" })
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
          intl.formatMessage({ id: "Author" })
        ),
        input({
          class: "input",
          id: "creatorUsername",
          name: "creatorUsername",
          placeholder: "nykula"
        })
      ),
      button(
        { class: "btn btn-primary mt-3" },
        intl.formatMessage({ id: "Import quiz" })
      )
    )
  );
}

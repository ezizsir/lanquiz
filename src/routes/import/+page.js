import { h } from "preact";
import Helmet from "preact-helmet";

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
import { useIntl } from "../../lib/intl.js";

export function ImportPage() {
  const intl = useIntl();
  return div(
    { class: "px-4" },
    h(Helmet, {
      title: intl.formatMessage({ id: "Import quiz" })
    }),
    p(
      { class: "mb-4 mt-4" },
      a(
        {
          class: "link link-secondary",
          href: `/`
        },
        intl.formatMessage({ id: "Quiz list" })
      )
    ),
    h1({ class: "text-4xl" }, intl.formatMessage({ id: "Import" })),
    form(
      {
        action: `/api/import`,
        method: "POST"
      },
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "quizId" },
          intl.formatMessage({ id: "URL" })
        ),
        input({ class: "input", id: "quizId", name: "quizId", type: "url" })
      ),
      p(null, intl.formatMessage({ id: "or" })),
      fieldset(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "search" },
          intl.formatMessage({ id: "Search" })
        ),
        input({
          class: "input",
          id: "search",
          name: "search",
          placeholder: "unity beginner lesson 11"
        })
      ),
      p(
        { class: "fieldset" },
        label(
          { class: "fieldset-legend", for: "author" },
          intl.formatMessage({ id: "Author" })
        ),
        input({
          class: "input",
          id: "author",
          name: "author",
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

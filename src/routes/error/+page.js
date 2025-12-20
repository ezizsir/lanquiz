import { useMeta, useTitle } from "hoofd/preact";
import { useRoute } from "preact-iso";

import { a, div, h1, p } from "../../lib/html.js";
import { useIntl } from "../../lib/intl.js";

export function ErrorPage() {
  const { query } = useRoute();
  const intl = useIntl();
  useMeta({ content: "noindex", name: "robots" });

  const title = query.message || intl.formatMessage({ id: "Not found" });
  useTitle(title);

  return div(
    { class: "px-4" },
    p(
      { class: "my-4" },
      a(
        { class: "link link-secondary", href: `/` },
        intl.formatMessage({ id: "Quiz list" })
      )
    ),
    div(
      { class: "bg-base-100 card shadow-sm" },
      div({ class: "card-body" }, h1({ class: "card-title" }, title))
    )
  );
}

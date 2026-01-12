import { useMeta, useTitle } from "hoofd/preact";

import { a, div, h1, p } from "../../lib/evikit/html.js";
import { useIntl } from "../../lib/evikit/intl.js";
import { useStatus } from "../../lib/evikit/use-status.js";

/** @param {{ children?: import("preact").ComponentChildren, error?: unknown }} props */
export function ErrorPage({ children, error }) {
  const intl = useIntl();
  const status = useStatus({ error });
  useMeta({ content: "noindex", name: "robots" });
  useTitle(status);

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
      div({ class: "card-body" }, h1({ class: "card-title" }, status), children)
    )
  );
}

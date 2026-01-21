import { useMeta, useTitle } from "hoofd/preact";

import { a, div, h1, p } from "../lib/evikit/html.js";
import { useI18n } from "../lib/evikit/i18n.js";
import { useStatus } from "../lib/evikit/use-status.js";

/** @param {{ children?: import("preact").ComponentChildren, error?: unknown }} props */
export function ErrorPage({ children, error }) {
  const i18n = useI18n();
  const status = useStatus(error);
  useMeta({ content: "noindex", name: "robots" });
  useTitle(status);

  return div(
    { class: "px-4" },
    p(
      { class: "my-4" },
      a({ class: "link link-secondary", href: `/` }, i18n.gettext("Quiz list"))
    ),
    div(
      { class: "bg-base-100 card shadow-sm" },
      div({ class: "card-body" }, h1({ class: "card-title" }, status), children)
    )
  );
}

import { a, div, h1, p, useI18n, useStatus } from "evikit";
import { useMeta, useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../lib/footer.js";

/** @param {{ children?: import("preact").ComponentChildren, error?: unknown }} props */
export function ErrorPage({ children, error }) {
  const i18n = useI18n();
  const status = useStatus(error);
  useMeta({ content: "noindex", name: "robots" });
  useTitle(status);

  return div(
    { class: "p-4" },
    p(
      { class: "mb-4" },
      a({ class: "link link-secondary", href: `/` }, i18n.gettext("Quiz list"))
    ),
    div(
      { class: "bg-base-100 p-6 rounded-lg shadow-sm" },
      h1({ class: "card-title" }, status),
      children
    ),
    h(Footer, null)
  );
}

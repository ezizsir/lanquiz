import { a, div, h1, header, main, span, useI18n, useStatus } from "evikit";
import { useMeta, useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../lib/footer.js";

/** @param {{ children?: import("preact").ComponentChildren, error?: unknown }} props */
export function ErrorPage({ children, error }) {
  const i18n = useI18n();
  const status = useStatus(error);
  const display = /\b(?:null|undefined)\b/.test(status) ? "404" : status;
  useMeta({ content: "noindex", name: "robots" });
  useTitle(display);

  return div(
    { class: "shell shell-narrow" },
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
      div(
        { class: "paper error-card" },
        h1({ class: "page-title" }, display),
        children
      )
    ),
    h(Footer, null)
  );
}

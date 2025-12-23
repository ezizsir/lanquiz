import { useMeta, useTitle } from "hoofd/preact";
import { HttpError } from "http-errors";
import { useEffect } from "preact/hooks";

import { a, div, h1, p } from "../../lib/html.js";
import { useIntl } from "../../lib/intl.js";

/** @param {{ children?: import("preact").ComponentChildren, error?: unknown }} props */
export function ErrorPage({ children, error }) {
  const intl = useIntl();
  useMeta({ content: "noindex", name: "robots" });

  // https://indieweb.org/meta_http-equiv_status
  const status = error
    ? error instanceof HttpError
      ? `${error.statusCode} ${error.message}`
      : "500 Internal Server Error"
    : "404 Not Found";
  useMeta({ content: status, httpEquiv: "status" });
  useTitle(status);

  useEffect(() => {
    if (error) {
      console.error(error);
    }
  }, [error]);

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

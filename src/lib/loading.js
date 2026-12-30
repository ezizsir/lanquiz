import { div, h1 } from "evikit";
import { h } from "preact";

import { Footer } from "./footer.js";

export function Loading() {
  return div(
    { class: "shell shell-narrow" },
    div(
      { "aria-busy": "true", class: "loading-state" },
      h1({ class: "loading-dots" }, "...")
    ),
    h(Footer, null)
  );
}

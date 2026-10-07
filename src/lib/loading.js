import { div, h1 } from "evikit";
import { h } from "preact";

import { Footer } from "./footer.js";

export function Loading() {
  return div({ class: "p-4" }, h1(null, "..."), h(Footer, null));
}

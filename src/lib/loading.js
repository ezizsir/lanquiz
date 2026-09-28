import { h1 } from "evikit";
import { Fragment, h } from "preact";

import { Footer } from "./footer.js";

export function Loading() {
  return h(Fragment, null, h1({ class: "mt-4 px-4" }, "..."), h(Footer, null));
}

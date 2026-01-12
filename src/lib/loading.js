import { Fragment, h } from "preact";

import { h1 } from "./evikit/html.js";

export function Loading() {
  return h(Fragment, null, h1({ class: "mt-4 px-4" }, "..."));
}

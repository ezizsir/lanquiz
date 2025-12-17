import { Fragment, h } from "preact";
import Helmet from "preact-helmet";

import { h1 } from "./html.js";

export function Loading() {
  return h(
    Fragment,
    null,
    h(Helmet, { title: "..." }),
    h1({ class: "mt-4 px-4" }, "...")
  );
}

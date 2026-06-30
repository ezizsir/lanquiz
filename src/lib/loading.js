import { h1 } from "evikit";
import { Fragment, h } from "preact";

export function Loading() {
  return h(Fragment, null, h1({ class: "mt-4 px-4" }, "..."));
}

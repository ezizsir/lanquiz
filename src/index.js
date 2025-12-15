import { h } from "preact";
import Helmet from "preact-helmet";

import "./index.css";
import { ErrorBoundary, hydrate, prerender as ssr } from "preact-iso";
import { LocationProvider, Router } from "preact-iso";
import { locationStub } from "preact-iso/prerender";

import { HomePage } from "./routes/+page.js";
import { DetailsSlugIdPage } from "./routes/details/[slug]/[id]/+page.js";
import { HostPinPage } from "./routes/host/[pin]/+page.js";
import { ImportPage } from "./routes/import/+page.js";
import { PlayIdPage } from "./routes/play/[id]/+page.js";

// eslint-disable-next-line no-empty-pattern
export function App({}) {
  return h(
    "div",
    null,
    h(
      LocationProvider,
      null,
      h(
        ErrorBoundary,
        null,
        h(
          Router,
          null,
          h(DetailsSlugIdPage, { path: "/:lang/details/:slug/:id" }),
          h(HostPinPage, { path: "/:lang/host/:pin" }),
          h(ImportPage, { path: "/:lang/import" }),
          h(PlayIdPage, { path: "/:lang/play/:id" }),
          h(HomePage, { path: "/:lang" }),
          h(Lang, { path: "/" }),
        ),
      ),
    ),
    h(
      "p",
      null,
      h(
        "a",
        {
          href: "https://codeberg.org/nykula/lanquiz",
          rel: "noopener noreferrer",
          target: "_blank",
        },
        "Lanquiz",
      ),
    ),
  );
}

/** @param {{ url: string }} data */
export async function prerender(data) {
  await locationStub(data.url);
  const { html, links } = await ssr(h(App, null));
  const head = Helmet.rewind();
  return {
    // In production ../index.js, data also contains return value of api route with same path.
    data,

    head: {
      elements: new Set([
        {
          props: {
            content: "This is a prerendered Preact app",
            name: "description",
          },
          type: "meta",
        },
      ]),
      lang: "uk",
      title: head.title.toString(),
    },
    html,
    links,
  };
}

if (typeof window !== "undefined") {
  const app = document.getElementById("app");
  if (!app) {
    throw new Error("#app not found");
  }
  hydrate(h(App, null), app);
}

function Lang() {
  return h("ol", {}, [
    h("li", {}, h("a", { href: "/en" }, "English")),
    h("li", {}, h("a", { href: "/uk" }, "Українська")),
  ]);
}

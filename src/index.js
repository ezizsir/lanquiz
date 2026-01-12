import { h } from "preact";
import { Route } from "preact-iso";

import { acceptLanguages } from "./lib/accept.js";
import { a, div, p } from "./lib/evikit/html.js";
import { hydrate, ssr, SsrProvider } from "./lib/evikit/ssr.js";
import { HomePage } from "./routes/+page.js";
import { CreatePage } from "./routes/create/+page.js";
import { DetailsSlugIdPage } from "./routes/details/[slug]/[id]/+page.js";
import { ErrorPage } from "./routes/error/+page.js";
import { HostPinPage } from "./routes/host/[pin]/+page.js";
import { ImportPage } from "./routes/import/+page.js";
import { PlayIdPage } from "./routes/play/[id]/+page.js";

acceptLanguages();

/** @param {{ children?: import("preact").ComponentChildren, intl?: import("@formatjs/intl").IntlShape<string>, dehydratedState?: { queries: any[] } }} props */
export function App({ dehydratedState, intl }) {
  return div(
    null,
    h(
      SsrProvider,
      { dehydratedState, intl },
      h(Route, { component: HomePage, path: "/" }),
      h(Route, { component: CreatePage, path: "/create" }),
      h(Route, { component: DetailsSlugIdPage, path: "/details/:slug/:id" }),
      h(Route, { component: HostPinPage, path: "/host/:pin" }),
      h(Route, { component: ImportPage, path: "/import" }),
      h(Route, { component: PlayIdPage, path: "/play/:id" }),
      h(Route, { component: ErrorPage, default: true })
    ),
    p(
      { class: "my-4 px-4" },
      a(
        {
          class: "link link-secondary",
          href: "https://codeberg.org/nykula/lanquiz",
          rel: "noopener noreferrer",
          target: "_blank"
        },
        "Lanquiz"
      )
    )
  );
}

/** @param {{ langs?: string[], url: string }} data */
export async function prerender(data) {
  return ssr({ App, data });
}

hydrate({ App, renderTarget: "#app" });

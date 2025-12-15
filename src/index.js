import { h } from "preact";
import Helmet from "preact-helmet";

import "./index.css";
import { ErrorBoundary, hydrate, prerender as ssr } from "preact-iso";
import { LocationProvider, Router } from "preact-iso";
import { locationStub } from "preact-iso/prerender";
import { useEffect, useState } from "preact/hooks";

import { a, div, li, ol, p } from "./lib/html.js";
import { Prerender } from "./lib/server/prerender.js";
import { HomePage } from "./routes/+page.js";
import { DetailsSlugIdPage } from "./routes/details/[slug]/[id]/+page.js";
import { HostPinPage } from "./routes/host/[pin]/+page.js";
import { ImportPage } from "./routes/import/+page.js";
import { PlayIdPage } from "./routes/play/[id]/+page.js";

/** @param {any} prerenderData */
export function App({ prerenderData }) {
  const [data, setData] = useState(prerenderData);
  useEffect(() => {
    setData(undefined);
  }, []);

  return div(
    null,
    h(
      Prerender.Provider,
      { value: data },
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
            h(Lang, { path: "/" })
          )
        )
      )
    ),
    p(
      null,
      a(
        {
          href: "https://codeberg.org/nykula/lanquiz",
          rel: "noopener noreferrer",
          target: "_blank"
        },
        "Lanquiz"
      )
    )
  );
}

/** @param {{ url: string }} data */
export async function prerender(data) {
  await locationStub(data.url);
  const { html, links } = await ssr(h(App, {}), {
    props: {
      prerenderData: Object.keys(data).every(
        (key) => key == "ssr" || key == "url" || key == "route"
      )
        ? /* Nothing added by API fetching, probably no matching route. */ undefined
        : data
    }
  });
  const head = Helmet.rewind();
  return {
    // In production ../index.js, data also contains return value of api route with same path.
    data,

    head: {
      elements: new Set([
        {
          props: {
            content: "This is a prerendered Preact app",
            name: "description"
          },
          type: "meta"
        }
      ]),
      lang: "uk",
      title: head.title.toString()
    },
    html,
    links
  };
}

if (typeof window !== "undefined") {
  const app = document.getElementById("app");
  if (!app) {
    throw new Error("#app not found");
  }
  let data;
  const prerender = document.querySelector("#preact-prerender-data");
  if (prerender) {
    data = JSON.parse(prerender.textContent);
    prerender.remove();
  }
  hydrate(h(App, { prerenderData: data }), app);
}

function Lang() {
  return ol({}, [
    li({}, a({ href: "/en" }, "English")),
    li({}, a({ href: "/uk" }, "Українська"))
  ]);
}

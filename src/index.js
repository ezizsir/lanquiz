import { toStatic } from "hoofd/preact";
import { h } from "preact";
import {
  ErrorBoundary,
  hydrate,
  LocationProvider,
  Route,
  Router,
  prerender as ssr
} from "preact-iso";
import { locationStub } from "preact-iso/prerender";
import { useEffect, useState } from "preact/hooks";

import { a, div, p } from "./lib/html.js";
import { getIntl, RawIntlProvider } from "./lib/intl.js";
import { Prerender } from "./lib/server/prerender.js";
import { HomePage } from "./routes/+page.js";
import { DetailsSlugIdPage } from "./routes/details/[slug]/[id]/+page.js";
import { ErrorPage } from "./routes/error/+page.js";
import { HostPinPage } from "./routes/host/[pin]/+page.js";
import { ImportPage } from "./routes/import/+page.js";
import { PlayIdPage } from "./routes/play/[id]/+page.js";

/** @param {{ intl?: import("@formatjs/intl").IntlShape<string>, prerenderData?: any }} props */
export function App({ intl, prerenderData }) {
  const [data, setData] = useState(prerenderData);
  useEffect(() => {
    setData(undefined);
  }, []);

  return div(
    null,
    h(
      RawIntlProvider,
      { value: /** @type {any} */ (intl) },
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
              h(Route, { component: HomePage, path: "/" }),
              h(Route, {
                component: DetailsSlugIdPage,
                path: "/details/:slug/:id"
              }),
              h(Route, { component: HostPinPage, path: "/host/:pin" }),
              h(Route, { component: ImportPage, path: "/import" }),
              h(Route, { component: PlayIdPage, path: "/play/:id" }),
              h(Route, { component: ErrorPage, default: true })
            )
          )
        )
      )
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
  const intl = await getIntl(data.langs);
  await locationStub(data.url);
  const { html, links } = await ssr(h(App, /** @type {any} */ ({})), {
    props: {
      intl,
      prerenderData: Object.keys(data).every(
        (key) =>
          /* @preact/preset-vite */
          key == "ssr" ||
          key == "url" ||
          key == "route" ||
          /* Mine. */
          key == "lang"
      )
        ? /* Nothing added by API fetching, probably no matching route. */ undefined
        : data
    }
  });
  const { metas, title } = toStatic();
  return {
    // In production ../index.js, data also contains return value of api route with same path.
    data,

    head: {
      elements: new Set(
        metas.map((props) => ({
          props: Object.fromEntries(
            Object.entries(props).map(([name, content]) => [
              name,
              String(content)
            ])
          ),
          type: "meta"
        }))
      ),
      lang: intl.locale,
      title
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
  (async () => {
    const intl = await getIntl(navigator.languages);
    hydrate(h(App, { intl, prerenderData: data }), app);
  })();
}

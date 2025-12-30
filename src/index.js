import { toStatic } from "hoofd/preact";
import { HttpError } from "http-errors";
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
import { useState } from "preact/hooks";

import { a, div, p } from "./lib/html.js";
import { getIntl, RawIntlProvider } from "./lib/intl.js";
import {
  dehydrate,
  Hydrate,
  QueryClient,
  QueryClientProvider
} from "./lib/query.js";
import { queryApiRouteWithSamePath } from "./lib/use-api-route-with-same-path.js";
import { HomePage } from "./routes/+page.js";
import { CreatePage } from "./routes/create/+page.js";
import { DetailsSlugIdPage } from "./routes/details/[slug]/[id]/+page.js";
import { ErrorPage } from "./routes/error/+page.js";
import { HostPinPage } from "./routes/host/[pin]/+page.js";
import { ImportPage } from "./routes/import/+page.js";
import { PlayIdPage } from "./routes/play/[id]/+page.js";

/** @param {{ children?: import("preact").ComponentChildren, intl?: import("@formatjs/intl").IntlShape<string>, dehydratedState?: { queries: any[] } }} props */
export function App({ dehydratedState, intl }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 1000 } } })
  );

  return div(
    null,
    h(
      RawIntlProvider,
      { value: /** @type {any} */ (intl) },
      h(
        QueryClientProvider,
        { client: queryClient },
        h(
          Hydrate,
          { state: dehydratedState },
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
                h(Route, { component: CreatePage, path: "/create" }),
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

  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 0 } }
  });
  await queryClient.prefetchQuery(
    queryApiRouteWithSamePath({
      host: process.env.ORIGIN || "http://localhost:5173",
      lang: intl.locale,
      path: data.url
    })
  );
  const dehydratedState = dehydrate(queryClient, {
    shouldRedactErrors: (error) =>
      !(error instanceof HttpError && error.statusCode == 404)
  });

  await locationStub(data.url);
  const { html, links } = await ssr(h(App, {}), {
    props: { dehydratedState, intl }
  });
  const { metas, title } = toStatic();

  return {
    data: { ...data, dehydratedState },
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
    hydrate(h(App, { dehydratedState: data?.dehydratedState, intl }), app);
  })();
}

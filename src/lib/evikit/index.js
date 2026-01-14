import { toStatic } from "hoofd/preact";
import { HttpError } from "http-errors";
import { h } from "preact";
import {
  ErrorBoundary,
  hydrate as iso,
  Router as IsoRouter,
  LocationProvider,
  prerender
} from "preact-iso";
import { locationStub } from "preact-iso/prerender";
import { useState } from "preact/hooks";

import { getIntl, RawIntlProvider } from "./intl.js";
import {
  dehydrate,
  Hydrate,
  QueryClient,
  QueryClientProvider
} from "./query.js";
import { queryApiRouteWithSamePath } from "./use-api-route-with-same-path.js";

/** @param {{ App: (props: { dehydratedState: any, intl: any } ) => import("preact").VNode, renderTarget: string }} props */
export function hydrate({ App, renderTarget }) {
  if (typeof window !== "undefined") {
    const app = document.querySelector(renderTarget);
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
      iso(
        h(App, {
          dehydratedState: data?.dehydratedState,
          intl: await getIntl(navigator.languages)
        }),
        app
      );
    })();
  }
}

/** @param {{ children?: import("preact").ComponentChildren, dehydratedState?: { queries: any[] } | undefined, intl?: import("@formatjs/intl").IntlShape<string> | undefined }} props */
export function Router({ children, dehydratedState, intl }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 1000 } } })
  );

  return h(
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
          h(ErrorBoundary, null, h(IsoRouter, null, children))
        )
      )
    )
  );
}

/** @param {{ App: (props: { children?: import("preact").ComponentChildren, dehydratedState?: { queries: any[] } | undefined, intl?: import("@formatjs/intl").IntlShape<string> | undefined }) => import("preact").VNode, data: { langs?: string[], url: string } }} props */
export async function ssr({ App, data }) {
  const intl = await getIntl(data.langs);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 0 } }
  });
  await queryClient.prefetchQuery(
    queryApiRouteWithSamePath({
      lang: intl.locale,
      origin: process.env["ORIGIN"] || "http://localhost:5173",
      path: data.url
    })
  );
  const dehydratedState = dehydrate(queryClient, {
    shouldRedactErrors: (error) =>
      !(error instanceof HttpError && error.statusCode == 404)
  });

  locationStub(data.url);
  const { html, links } = await prerender(h(App, {}), {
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

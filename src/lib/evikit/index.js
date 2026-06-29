import { toStatic } from "hoofd/preact";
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

import { getI18n, Po, RawI18nProvider } from "./i18n.js";
import {
  dehydrate,
  Hydrate,
  QueryClient,
  QueryClientProvider
} from "./query.js";
import { queryApi } from "./use-api.js";

/**
 * @param {(props: { dehydratedState?: ReturnType<import("./query.js").dehydrate> | undefined, i18n: ReturnType<import("./i18n.js").useI18n> } ) => import("preact").VNode} App
 * @param {string} renderTarget
 */
export async function hydrate(App, renderTarget) {
  if (typeof window !== "undefined") {
    const app = document.querySelector(renderTarget);
    if (!app) {
      throw new Error(`${renderTarget} not found`);
    }
    let data;
    const prerender = document.querySelector("#preact-prerender-data");
    if (prerender) {
      data = JSON.parse(prerender.textContent);
      prerender.remove();
    }

    // If api and hydrate run in the same process, keep value from api.
    // Avoid infinite recursion.
    if (!Po.value) {
      Po.set(
        async (lang) =>
          await (
            await fetch(`${location.origin}/po/${encodeURIComponent(lang)}`)
          ).json()
      );
    }

    iso(
      h(App, {
        dehydratedState: data?.dehydratedState,
        // `window` matters. We want JSDOM navigator in tests, not Node.js one.
        i18n: await getI18n(...window.navigator.languages)
      }),
      app
    );
  }
}

/** @param {{ children?: import("preact").ComponentChildren, dehydratedState?: ReturnType<import("./query.js").dehydrate> | undefined, i18n: ReturnType<import("./i18n.js").useI18n> }} props */
export function Router({ children, dehydratedState, i18n }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 1000 } } })
  );

  return h(
    RawI18nProvider,
    { value: /** @type {any} */ (i18n) },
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

/**
 * @param {(props: { dehydratedState?: ReturnType<import("./query.js").dehydrate> | undefined, i18n: ReturnType<import("./i18n.js").useI18n> }) => import("preact").VNode} App
 * @param {{ lang?: string, url: string }} data
 */
export async function ssr(App, data) {
  const origin = process.env["ORIGIN"] || "http://localhost:5173";
  const i18n = await getI18n(...(data.lang ? [data.lang] : []));

  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 0 } }
  });
  await queryClient.prefetchQuery(
    queryApi({ lang: i18n.getLocale(), origin, path: data.url })
  );
  const dehydratedState = dehydrate(queryClient, {
    shouldRedactErrors: (error) => {
      const { name } = /** @type {any} */ (error);
      return !(Number(name) && name == "404");
    }
  });

  locationStub(data.url);
  const { html, links } = await prerender(h(/** @type {any} */ (App), {}), {
    props: { dehydratedState, i18n }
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
      lang: i18n.getLocale(),
      title
    },
    html,
    links
  };
}

import createHttpError from "http-errors";
import { useLocation, useRoute } from "preact-iso";
import { parse } from "valibot";

import { useQuery, useQueryClient } from "./query.js";

/** @param {{ lang?: string, origin: string | undefined, path: string, schema?: any }} props */
export function queryApiRouteWithSamePath({ lang, origin, path, schema }) {
  const queryKey =
    path == "/" ? ["home"] : path.split("/").slice(1).map(decodeURIComponent);

  return {
    queryFn: async () => {
      const response = await fetch(
        (origin || "") +
          path.replace(/^\//, "/api/").replace(/^\/api\/$/, "/api"),
        { headers: lang ? { "Accept-Language": lang } : {} }
      );
      if (response.status >= 400) {
        throw createHttpError(response.status, await response.text());
      }
      const json = await response.json();
      return schema ? parse(schema, json) : json;
    },
    queryKey
  };
}

/** @type {import("./use-api-route-with-same-path-template.js").UseApiRouteWithSamePathTemplate} */
export function useApiRouteWithSamePath(routeType) {
  const { params, path } = useRoute();
  const queryClient = useQueryClient();
  const { url } = useLocation();

  const { queryFn, queryKey } = queryApiRouteWithSamePath({
    origin: url[0] == "/" ? undefined : new URL(url).origin,
    path,
    schema: routeType.outputs[200]
  });
  const { data, error } = useQuery({ queryFn, queryKey });

  return {
    data,
    error,
    params,
    path,
    refresh: () => queryClient.invalidateQueries({ queryKey })
  };
}

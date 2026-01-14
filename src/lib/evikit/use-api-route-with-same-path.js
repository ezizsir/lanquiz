import createHttpError from "http-errors";
import { useRoute } from "preact-iso";
import { parse } from "valibot";

import { useQuery, useQueryClient } from "./query.js";

/** @param {{ host?: string, lang?: string, path: string, schema?: any }} props */
export function queryApiRouteWithSamePath({ host, lang, path, schema }) {
  const queryKey =
    path == "/" ? ["home"] : path.split("/").slice(1).map(decodeURIComponent);

  return {
    queryFn: async () => {
      const response = await fetch(
        (host || "") +
          path.replace(/^\//, "/api/").replace(/^\/api\/$/, "/api"),
        { headers: lang ? { "Accept-Language": lang } : undefined }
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

  const { queryFn, queryKey } = queryApiRouteWithSamePath({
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

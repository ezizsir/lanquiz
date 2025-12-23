import { useMeta } from "hoofd/preact";
import createHttpError from "http-errors";
import { useRoute } from "preact-iso";
import { useEffect } from "preact/hooks";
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
export function useApiRouteWithSamePath({ schema }) {
  const { params, path } = useRoute();
  const queryClient = useQueryClient();

  const { queryFn, queryKey } = queryApiRouteWithSamePath({ path, schema });
  const { data, error } = useQuery({ queryFn, queryKey });

  useEffect(() => {
    if (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "🤔");
    }
  }, [error]);

  // https://indieweb.org/meta_http-equiv_status
  useMeta({
    content: error
      ? createHttpError.isHttpError(error)
        ? `${error.statusCode} ${error.message}`
        : "500 Internal Server Error"
      : "200 OK",
    httpEquiv: "status"
  });

  return {
    data,
    params,
    path,
    refresh: () => queryClient.invalidateQueries({ queryKey })
  };
}

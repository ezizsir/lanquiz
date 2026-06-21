import { useRoute } from "preact-iso";
import { parse } from "valibot";

import { jsdomCookie } from "./jsdom-cookie.js";
import { useQuery } from "./query.js";

/** @param {{ lang?: string, origin: string | undefined, path: string, schema?: any }} props */
export function queryApi({ lang, origin, path, schema }) {
  const queryKey =
    path == "/" ? ["home"] : path.split("/").slice(1).map(decodeURIComponent);

  return {
    queryFn: async () => {
      const response = await fetch(
        (origin || "") +
          path.replace(/^\//, "/api/").replace(/^\/api\/$/, "/api"),
        {
          headers: {
            ...(lang ? { "Accept-Language": lang } : {}),
            Cookie: jsdomCookie.setCookie.join("; ")
          }
        }
      );
      if (response.status >= 400) {
        const error = new Error(await response.text());
        error.name = response.status.toString();
        throw Error;
      }
      const json = await response.json();
      return schema ? parse(schema, json) : json;
    },
    queryKey
  };
}

/** @param {{ outputs: { 200: any } }} routeType */
export function useApi(routeType) {
  const { path } = useRoute();
  const { queryFn, queryKey } = queryApi({
    origin: location.origin,
    path,
    schema: routeType.outputs[200]
  });
  const { data, error } = useQuery({ queryFn, queryKey });
  return { data, error };
}

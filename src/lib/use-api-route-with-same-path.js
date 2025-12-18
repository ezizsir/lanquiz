import { useRoute } from "preact-iso";
import { useContext, useEffect, useState } from "preact/hooks";
import { up } from "up-fetch";

import { Prerender } from "./server/prerender.js";

/** @type {import("./use-api-route-with-same-path-template.js").UseApiRouteWithSamePathTemplate} */
export function useApiRouteWithSamePath({ schema }) {
  const { params, path } = useRoute();

  const [data, setData] = useState(useContext(Prerender));

  const [refreshedAt, setRefreshedAt] = useState(data ? 0 : Date.now());

  useEffect(() => {
    if (refreshedAt) {
      up(fetch)(path.replace(/^\//, "/api/").replace(/^\/api\/$/, "/api"), {
        schema: /** @type {any} */ (schema)
      }).then(setData);
    }
    return () => {};
  }, [refreshedAt]);

  return { data, params, path, refresh: () => setRefreshedAt(Date.now()) };
}

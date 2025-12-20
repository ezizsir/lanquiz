import { useRoute } from "preact-iso";
import { useContext, useEffect, useState } from "preact/hooks";
import { parse } from "valibot";

import { Prerender } from "./server/prerender.js";

/** @type {import("./use-api-route-with-same-path-template.js").UseApiRouteWithSamePathTemplate} */
export function useApiRouteWithSamePath({ schema }) {
  const { params, path } = useRoute();

  const [data, setData] = useState(useContext(Prerender));

  const [refreshedAt, setRefreshedAt] = useState(data ? 0 : Date.now());

  useEffect(() => {
    if (refreshedAt) {
      fetch(path.replace(/^\//, "/api/").replace(/^\/api\/$/, "/api"))
        .then(async (response) => {
          if (response.status >= 400) {
            throw new Error(await response.text());
          }
          setData(parse(/** @type {any} */ (schema), await response.json()));
        })
        .catch((error) => {
          console.error(error);
          alert(error?.message);
        });
    }
    return () => {};
  }, [refreshedAt]);

  return { data, params, path, refresh: () => setRefreshedAt(Date.now()) };
}

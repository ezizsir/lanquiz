import { useRoute } from "preact-iso";
import { useContext, useEffect, useState } from "preact/hooks";
import { up } from "up-fetch";

import { Prerender } from "./server/prerender.js";

/**
 * @template T
 * @param {{ schema: T }} params
 */
export function useApiRouteWithSamePath({ schema }) {
  const { params, path } = useRoute();

  const [data, setData] = useState(
    /** @type {import("zod").infer<typeof schema> | undefined} */ (
      useContext(Prerender)
    )
  );

  const [refreshedAt, setRefreshedAt] = useState(data ? 0 : Date.now());

  useEffect(() => {
    if (refreshedAt) {
      up(fetch)(
        path.replace(/^\/(en|uk)/, (lang) => lang + "/api"),
        { schema: /** @type {any} */ (schema) }
      ).then(setData);
    }
    return () => {};
  }, [refreshedAt]);

  return { data, params, path, refresh: () => setRefreshedAt(Date.now()) };
}

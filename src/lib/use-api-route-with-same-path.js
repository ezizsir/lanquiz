import { useRoute } from "preact-iso";
import { useEffect, useState } from "preact/hooks";
import { up } from "up-fetch";

/**
 * @template T
 * @param {{ schema: T }} params
 */
export function useApiRouteWithSamePath({ schema }) {
  const { params, path } = useRoute();

  const [data, setData] = useState(
    /** @type {import("zod").infer<typeof schema> | undefined} */ (undefined),
  );

  const [refreshedAt, setRefreshedAt] = useState(0);

  useEffect(() => {
    const prerender = document.querySelector("#preact-prerender-data");
    if (prerender) {
      const data = JSON.parse(prerender.textContent);
      if (data && data.url == path) {
        setData(data);
      } else {
        setRefreshedAt(Date.now());
      }
      prerender.remove();
    } else {
      setRefreshedAt(Date.now());
    }
    return () => {};
  }, []);

  useEffect(() => {
    if (refreshedAt) {
      up(fetch)(
        path.replace(/^\/(en|uk)/, (lang) => lang + "/api"),
        { schema: /** @type {any} */ (schema) },
      ).then(setData);
    }
    return () => {};
  }, [refreshedAt]);

  return { data, params, path, refresh: () => setRefreshedAt(Date.now()) };
}

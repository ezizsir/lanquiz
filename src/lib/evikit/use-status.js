import { useMeta } from "hoofd/preact";
import { useEffect } from "preact/hooks";

/** @param {unknown} error */
export function useStatus(error) {
  const e = /** @type {Error | undefined} */ (error);
  // https://indieweb.org/meta_http-equiv_status
  const status = e ? `${e.name} ${e.message}` : "404 Not Found";
  useMeta({ content: status, httpEquiv: "status" });

  useEffect(() => {
    if (error) {
      console.error(error);
    }
  }, [error]);

  return status;
}

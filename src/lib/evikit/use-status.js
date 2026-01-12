import { useMeta } from "hoofd/preact";
import { HttpError } from "http-errors";
import { useEffect } from "preact/hooks";

/** @param {{ error?: unknown }} props */
export function useStatus({ error }) {
  // https://indieweb.org/meta_http-equiv_status
  const status = error
    ? error instanceof HttpError
      ? `${error.statusCode} ${error.message}`
      : "500 Internal Server Error"
    : "404 Not Found";
  useMeta({ content: status, httpEquiv: "status" });

  useEffect(() => {
    if (error) {
      console.error(error);
    }
  }, [error]);

  return status;
}

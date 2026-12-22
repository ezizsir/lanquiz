import { file, optional } from "valibot";

/**
 * Evikit 2.15 only attaches its multipart file listener when an endpoint input
 * field is a bare `file()`; `optional(file())` reports type "optional", so the
 * upload is silently dropped. This schema validates exactly like
 * `optional(file())` (a missing field is fine, a non-file fails) but keeps the
 * "file" type for evikit. Valibot's `object()` skips a missing key when the
 * entry has a `fallback`, which is why the fallback is set too.
 *
 * @returns {import("valibot").OptionalSchema<import("valibot").FileSchema<undefined>, undefined>}
 */
export function optionalFile() {
  return /** @type {import("valibot").OptionalSchema<import("valibot").FileSchema<undefined>, undefined>} */ (
    /** @type {unknown} */ ({
      ...optional(file()),
      fallback: () => undefined,
      type: "file"
    })
  );
}

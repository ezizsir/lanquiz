import { useState } from "preact/hooks";
import { parse } from "valibot";

import { jsdomCookie } from "./jsdom-cookie.js";
import { useQueryClient } from "./query.js";

/**
 * @param {{ outputs: Record<number, import("valibot").ObjectSchema<any, undefined> | import("valibot").StringSchema<undefined>> }} schema
 * @param {(output: any) => any} [onSuccess]
 */
export function useEnhance(schema, onSuccess) {
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  /** @param {{ preventDefault: () => void, target: EventTarget | null }} event */
  async function onSubmit(event) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setBusy(true);
    const form = /** @type {HTMLFormElement} */ (event.target);
    let output;
    try {
      const body = new URLSearchParams();
      for (const input of [...form.querySelectorAll("input")]) {
        if (
          !input.disabled &&
          ((input.type != "checkbox" && input.type != "radio") || input.checked)
        ) {
          body.append(input.name, input.value);
        }
      }
      for (const select of [...form.querySelectorAll("select")]) {
        if (!select.disabled) {
          body.append(select.name, select.value);
        }
      }
      for (const textarea of [...form.querySelectorAll("textarea")]) {
        if (!textarea.disabled) {
          body.append(textarea.name, textarea.value);
        }
      }
      const response = await fetch(form.action, {
        body: body.toString(),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
          Cookie: jsdomCookie.setCookie.join("; ")
        },
        method: form.method,
        redirect: "manual" // Do not follow, just run callback.
      });
      const setCookie = response.headers.getSetCookie();
      if (setCookie.length) {
        jsdomCookie.setCookie = [...jsdomCookie.setCookie, ...setCookie];
      }
      if (response.status >= 400) {
        throw new Error(await response.text());
      }
      const json = await response.json();
      if (json.opaqueRedirectWorkaround) {
        const error = new Error(json.opaqueRedirectWorkaround.location);
        error.name = json.opaqueRedirectWorkaround.status;
        throw error;
      }
      const outputSchema =
        schema.outputs[
          json.opaqueRedirectWorkaround?.status || response.status
        ];
      if (!outputSchema) {
        const error = new Error(response.status.toString());
        error.name = response.status.toString();
        throw error;
      }
      output = parse(outputSchema, json);
    } catch (e) {
      const error = /** @type {Error} */ (e);
      if (error.name == "302") {
        if (new URL(location.href).pathname != error.message) {
          location.href = error.message;
          return;
        }
      } else {
        console.error(error);
        alert(error.message);
        return;
      }
    } finally {
      setTimeout(() => {
        setBusy(false);
      }, 1e3);
    }
    onSuccess?.(output);
    queryClient.invalidateQueries();
  }

  return { busy, onSubmit };
}

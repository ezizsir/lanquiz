import { useState } from "preact/hooks";
import { parse } from "valibot";

/** @param {{ output?: any, refresh?: () => void }} props */
export function useEnhance({ output, refresh }) {
  const [busy, setBusy] = useState(false);

  /** @param {{ preventDefault: () => void, target: EventTarget | null }} event */
  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setBusy(true);
    const form = /** @type {HTMLFormElement} */ (event.target);
    let result;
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
          "Content-Type": "application/x-www-form-urlencoded; charset=utf-8"
        },
        method: form.method,
        redirect: "manual" // Do not follow, just run callback.
      });
      if (response.status >= 400) {
        throw new Error(await response.text());
      }
      if (output) {
        result = parse(output, await response.json());
      }
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "😥");
      return;
    } finally {
      setTimeout(() => {
        setBusy(false);
      }, 1e3);
    }
    refresh?.();
    return result;
  }

  return { busy, handleSubmit };
}

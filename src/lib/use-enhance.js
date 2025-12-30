import { useState } from "preact/hooks";
import { parse } from "valibot";

/** @param {{ output?: any, refresh?: () => void }} props */
export function useEnhance({ output, refresh }) {
  const [busy, setBusy] = useState(false);

  /** @param {{ preventDefault: () => void, target: HTMLFormElement }} event */
  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setBusy(true);
    let result;
    try {
      const body = new URLSearchParams();
      for (const input of [...event.target.querySelectorAll("input")]) {
        if (
          !input.disabled &&
          ((input.type != "checkbox" && input.type != "radio") || input.checked)
        ) {
          body.append(input.name, input.value);
        }
      }
      for (const select of [...event.target.querySelectorAll("select")]) {
        if (!select.disabled) {
          body.append(select.name, select.value);
        }
      }
      for (const textarea of [...event.target.querySelectorAll("textarea")]) {
        if (!textarea.disabled) {
          body.append(textarea.name, textarea.value);
        }
      }
      const response = await fetch(event.target.action, {
        body: body.toString(),
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=utf-8"
        },
        method: event.target.method,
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

import { useState } from "preact/hooks";
import { parse } from "valibot";

/** @param {{ output?: any, refresh?: () => void }} props */
export function useEnhance({ output, refresh }) {
  const [busy, setBusy] = useState(false);

  /** @param {{ preventDefault: () => void, target: HTMLFormElement }} event */
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    /** @type {Headers | undefined} */
    let headers;
    let result;
    try {
      const body = new URLSearchParams();
      for (const input of [...event.target.querySelectorAll("input")]) {
        body.append(input.name, input.value);
      }
      const request = await fetch(event.target.action, {
        body: body.toString(),
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=utf-8"
        },
        method: event.target.method,
        redirect: "manual"
      });
      headers = request.headers;
      if (request.status >= 400) {
        throw new Error(await request.text());
      }
      if (!headers.get("location") && output) {
        result = parse(output, await request.json());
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
    const redirect = headers?.get("location");
    if (redirect) {
      if (redirect == location.href && refresh) {
        refresh();
      } else {
        location.href = redirect;
      }
    }
    return result;
  }

  return { busy, handleSubmit };
}

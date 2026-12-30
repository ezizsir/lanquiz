import { div, path, span, svg } from "evikit";
import { useEffect, useState } from "preact/hooks";

export const savedToastDuration = 2e3;

/**
 * A transient confirmation pill. Mount it with a changing `key` to show it;
 * it fades in, stays readable, then hides itself after `duration` ms.
 * @param {{ duration?: number, message: string }} props
 */
export function SavedToast({ duration = savedToastDuration, message }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setVisible(false);
    }, duration);
    return () => {
      clearTimeout(timeout);
    };
  }, [duration]);

  return visible
    ? div(
        {
          "aria-live": "polite",
          class:
            "saved-toast flex items-center gap-2 rounded-full bg-neutral px-4 py-2 font-semibold text-neutral-content shadow-lg",
          role: "status"
        },
        svg(
          {
            "aria-hidden": "true",
            class: "size-5 shrink-0",
            fill: "none",
            stroke: "currentColor",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            "stroke-width": 2.5,
            viewBox: "0 0 24 24"
          },
          path({ d: "M20 6 9 17l-5-5" })
        ),
        span(null, message)
      )
    : undefined;
}

import classNames from "classnames";
import { h } from "preact";

import { button, circle, path, span, svg } from "./html.js";

/** @param {{ answer: string, busy?: boolean, correct?: number, index: number, onclick?: () => void, thumbnail?: boolean }} props */
export function Pick({ answer, busy, correct, index, onclick, thumbnail }) {
  return button(
    {
      class: classNames(
        "btn",
        !index && "btn-error text-white dark:text-error-content",
        index == 1 && "btn-info text-white dark:text-info-content",
        index == 2 && "btn-warning text-white dark:text-warning-content",
        index == 3 && "btn-success text-white dark:text-success-content",
        busy && "btn-disabled",
        !thumbnail && "h-24 md:h-16 2xl:h-36",
        "2xl:rounded-xl",
        "w-full"
      ),
      onclick: () => {
        if (busy) return false;
        if (onclick) onclick();
      }
    },

    !index &&
      h(
        Shape,
        { alt: "triangle", thumbnail, viewBox: "0 0 16 16" },
        path({ d: "M8,1 L15,15 L0,15 Z" })
      ),
    index == 1 &&
      h(
        Shape,
        { alt: "diamond", thumbnail, viewBox: "0 0 2 2" },
        path({ d: "M1,0 L2,1 L1,2 L0,1 Z" })
      ),
    index == 2 &&
      h(
        Shape,
        { alt: "circle", thumbnail, viewBox: "0 0 16 16" },
        circle({ cx: 7, cy: 8, r: 7 })
      ),
    index == 3 &&
      h(
        Shape,
        { alt: "square", thumbnail, viewBox: "0 0 16 16" },
        path({ d: "M2,2 L14,2 L14,14 L2,14 Z" })
      ),

    span({
      class: classNames(
        "flex-1",
        thumbnail
          ? "text-[0.75rem] md:text-[0.45rem] lg:text-[0.5rem]"
          : "text-lg lg:text-xl 2xl:text-3xl"
      ),
      dangerouslySetInnerHTML: { __html: answer }
    }),

    correct === 1 &&
      h(
        Shape,
        { alt: "tick", thumbnail, viewBox: "0 0 16 16" },
        path({
          d: "M3,10 L7,14 L13,2",
          fill: "none",
          stroke: "currentColor",
          "stroke-linecap": "round",
          "stroke-width": 4
        })
      ),
    correct === 0 &&
      h(
        Shape,
        { alt: "cross", thumbnail, viewBox: "0 0 16 16" },
        ...["M3,3 L13,13", "M13,3 L3,13"].map((d) =>
          path({
            d,
            fill: "none",
            stroke: "currentColor",
            "stroke-linecap": "round",
            "stroke-width": 4
          })
        )
      )
  );
}

/** @param {{ alt: string, children?: import("preact").ComponentChildren, thumbnail?: boolean, viewBox: string }} props */
function Shape({ alt, children, thumbnail, viewBox }) {
  return span(
    { class: thumbnail ? "text-xl" : "text-3xl 2xl:text-5xl" },
    svg(
      {
        alt: "diamond",
        class: "h-[1em] w-[1em]",
        fill: "currentColor",
        height: 16,
        title: alt,
        viewBox,
        width: 16,
        xmlns: "http://www.w3.org/2000/svg"
      },
      children
    )
  );
}

import classNames from "classnames";

import { button, span } from "./html.js";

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
      span(
        {
          class: classNames(
            "pb-2 rotate-90",
            thumbnail ? "text-xl" : "text-3xl 2xl:text-5xl"
          )
        },
        "◀ "
      ),
    index == 1 &&
      span({ class: thumbnail ? "text-2xl" : "text-4xl 2xl:text-6xl" }, "◆ "),
    index == 2 &&
      span({ class: thumbnail ? "text-3xl" : "text-5xl 2xl:text-7xl" }, "● "),
    index == 3 &&
      span({ class: thumbnail ? "text-xl" : "text-3xl 2xl:text-5xl" }, "■ "),

    span(
      {
        class: classNames(
          "flex-1",
          thumbnail
            ? "text-[0.75rem] md:text-[0.45rem] lg:text-[0.5rem]"
            : "text-lg lg:text-xl 2xl:text-3xl"
        )
      },
      answer
    ),

    correct === 1 &&
      span({ class: thumbnail ? "text-3xl" : "text-3xl 2xl:text-5xl" }, " ✔️"),
    correct === 0 &&
      span({ class: thumbnail ? "text-xl" : "text-xl 2xl:text-3xl" }, " ❌")
  );
}

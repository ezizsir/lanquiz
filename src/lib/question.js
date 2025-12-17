import classNames from "classnames";
import { Fragment, h } from "preact";

import { figure, h1, img, p } from "./html.js";

/** @param {{ Content: { base64: string, imageId: string }[], image?: { alt: string, id: string, height: number, width: number } | null, question: string, time: string, thumbnail?: boolean }} props */
export function questionHeader({ Content, image, question, thumbnail, time }) {
  return h(
    Fragment,
    null,
    image
      ? Content.filter(({ imageId }) => imageId == image.id).map((content) =>
          figure(
            { class: "mb-4 pt-6", key: content.imageId },
            img({
              alt: image.alt,
              class: classNames(
                "object-contain",
                thumbnail ? "h-20 sm:h-40 md:h-32" : "h-32 sm:h-48 md:h-64",
                thumbnail ? "w-40 sm:w-80 md:w-64" : "w-80 sm:w-120 md:w-160"
              ),
              height: image.height,
              src: `data:image/png;base64,${content.base64}`,
              title: image.alt,
              width: image.width
            })
          )
        )
      : undefined,
    h1(
      {
        class: classNames(
          "card-title bg-base-100 justify-center p-4 rounded shadow-sm",
          !thumbnail && "2xl:mt-8 2xl:py-10 lg:text-3xl 2xl:text-5xl w-full"
        )
      },
      question
    ),
    p({ class: "my-2 dark:text-base-100 text-center 2xl:text-2xl" }, time)
  );
}

export const questionChoice =
  "card-actions grid grid-cols-1 md:grid-cols-2 gap-4 2xl:gap-6 w-full";

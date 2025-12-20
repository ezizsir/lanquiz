import classNames from "classnames";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

import { a, figure, h1, h2, img, p } from "./html.js";
import { useIntl } from "./intl.js";

/** @param {{ askedAt?: number, Content: { base64: string, imageId: string }[], image?: { alt: string, id: string, height: number, width: number } | null, onImageClick?: ({ alt, height, src, width }: { alt: string, height: number, src: string, width: number }) => void, question: string, time: number, thumbnail?: boolean }} props */
export function questionHeader({
  askedAt,
  Content,
  image,
  onImageClick,
  question,
  thumbnail,
  time
}) {
  const intl = useIntl();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1e3);
    return () => clearInterval(interval);
  }, []);

  return h(
    Fragment,
    null,
    image
      ? Content.filter(({ imageId }) => imageId == image.id).map((content) => {
          const src = `data:image/png;base64,${content.base64}`;
          return figure(
            { class: "mb-4 pt-6", key: content.imageId },
            a(
              {
                href: src,
                /** @param {Event} event */
                onclick: (event) => {
                  event.preventDefault();
                  if (onImageClick) {
                    onImageClick({
                      alt: image.alt,
                      height: image.height,
                      src,
                      width: image.width
                    });
                  }
                }
              },
              img({
                alt: image.alt,
                class: classNames(
                  "object-contain",
                  thumbnail ? "h-20 sm:h-40 md:h-32" : "h-32 sm:h-48 md:h-64",
                  thumbnail ? "w-40 sm:w-80 md:w-64" : "w-80 sm:w-120 md:w-160"
                ),
                height: image.height,
                src,
                title: image.alt,
                width: image.width
              })
            )
          );
        })
      : undefined,
    (thumbnail ? h2 : h1)({
      class: classNames(
        "block card-title bg-base-100 justify-center p-4 rounded shadow-sm",
        !thumbnail && "2xl:mt-8 2xl:py-10 lg:text-3xl 2xl:text-5xl w-full"
      ),
      dangerouslySetInnerHTML: { __html: question }
    }),
    p(
      {
        class: "my-2 dark:text-base-100 flex-initial text-center 2xl:text-2xl"
      },
      askedAt
        ? askedAt + time <= now
          ? intl.formatMessage({ id: "No time left" })
          : intl.formatMessage(
              { id: "{value} s" },
              { value: Math.floor((askedAt + time - now) / 1e3) }
            )
        : intl.formatMessage(
            { id: "{value} s" },
            { value: Math.floor(time / 1e3) }
          )
    )
  );
}

export const questionChoice =
  "card-actions grid grid-cols-1 md:grid-cols-2 gap-4 2xl:gap-6 w-full";

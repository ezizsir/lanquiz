import classNames from "classnames";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

import {
  a,
  div,
  fieldset,
  figure,
  h1,
  h2,
  img,
  input,
  label,
  p,
  span
} from "./evikit/html.js";
import { useIntl } from "./evikit/intl.js";

/** @param {{ thumbnail: boolean | undefined }} props */
export function questionCardTitle({ thumbnail }) {
  return classNames(
    "card-title justify-center rounded",
    thumbnail
      ? "h-32 md:h-24 2xl:h-48 px-4"
      : "2xl:mt-8 2xl:py-10 lg:text-3xl 2xl:text-5xl p-4 w-full"
  );
}

/** @param {{ askedAt?: number | undefined, edit?: boolean, image: (typeof import("./db/schema.js").ImageTable.$inferSelect & { src: string }) | null, index?: number, onImageClick?: ({ alt, height, src, width }: { alt: string, height: number, src: string, width: number }) => void, pickedAny?: boolean | undefined, question: string, time: number, thumbnail?: boolean }} props */
export function QuestionHeader({
  askedAt,
  edit,
  image,
  index,
  onImageClick,
  pickedAny,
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
      ? figure(
          { class: "mb-4 pt-6" },
          a(
            {
              href: image.src,
              /** @param {Event} event */
              onClick: (event) => {
                event.preventDefault();
                if (onImageClick) {
                  onImageClick({
                    alt: image.alt,
                    height: image.height,
                    src: image.src,
                    width: image.width
                  });
                }
              },
              /* Opt out of link hijacking by preact-iso router. */
              target: "_top"
            },
            img({
              alt: image.alt,
              class: classNames(
                "object-contain",
                thumbnail ? "h-20 sm:h-40 md:h-32" : "h-32 sm:h-48 md:h-64",
                thumbnail ? "w-40 sm:w-80 md:w-64" : "w-80 sm:w-120 md:w-160"
              ),
              height: image.height,
              src: image.src,
              title: image.alt,
              width: image.width
            })
          )
        )
      : undefined,

    edit && index != undefined
      ? fieldset(
          { class: "fieldset w-full" },
          label(
            { class: "fieldset-legend", for: "question" },
            intl.formatMessage({ id: "Question {value}" }, { value: index + 1 })
          ),
          input({
            class: "input w-full",
            defaultValue: question,
            id: "question",
            name: "question"
          })
        )
      : (thumbnail ? h2 : h1)(
          {
            class: classNames(
              questionCardTitle({ thumbnail }),
              "bg-base-100 shadow-sm"
            )
          },
          span({ dangerouslySetInnerHTML: { __html: question } })
        ),

    edit
      ? fieldset(
          { class: "fieldset" },
          label(
            { class: "fieldset-legend justify-center -mb-4" },
            intl.formatMessage({ id: "Time" })
          ),
          div(
            { class: "flex gap-2" },
            [
              {
                text: intl.formatMessage({ id: "{value} s" }, { value: 10 }),
                value: 10e3
              },
              {
                text: intl.formatMessage({ id: "{value} s" }, { value: 20 }),
                value: 20e3
              },
              {
                text: intl.formatMessage({ id: "{value} min" }, { value: 1 }),
                value: 60e3
              },
              {
                text: intl.formatMessage({ id: "{value} min" }, { value: 2 }),
                value: 120e3
              }
            ].map(({ text, value }) =>
              p(
                { key: value },
                label(
                  { class: "label px-4 py-2" },
                  input({
                    defaultChecked: value == time,
                    name: "time",
                    type: "radio",
                    value
                  }),
                  " ",
                  text
                )
              )
            )
          )
        )
      : p(
          {
            class:
              "my-2 dark:text-base-100 flex-initial text-center 2xl:text-2xl"
          },
          pickedAny
            ? intl.formatMessage({ id: "Waiting for next question..." })
            : askedAt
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

/** @param {{ image: typeof import("./db/schema.js").ImageTable.$inferSelect | null, intl: import("@formatjs/intl").IntlShape<string> }} props */
export function questionImageOrFavicon({ image, intl }) {
  const src = image ? `/storage/${image.storageId}` : "/static/favicon.svg";
  if (!image) {
    image = {
      alt: intl.formatMessage({
        id: "One big monitor and three small monitors connected to each other."
      }),
      createdAt: 0,
      height: 400,
      id: "",
      storageId: "",
      width: 400
    };
  }
  return { ...image, src };
}

export const questionChoice =
  "card-actions grid grid-cols-1 md:grid-cols-2 gap-4 2xl:gap-6 w-full";

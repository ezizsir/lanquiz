import classNames from "classnames";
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
  span,
  useI18n
} from "evikit";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

/** @param {{ thumbnail: boolean | undefined }} props */
export function questionCardTitle({ thumbnail }) {
  return classNames(
    "flex font-semibold items-center justify-center p-4 rounded text-center w-full",
    thumbnail ? "h-32 md:h-24" : "text-xl lg:text-3xl"
  );
}

/** @param {{ askedAt?: number | undefined, edit?: boolean, image: (import("valibot").InferInput<typeof import("./db/schema.js").Image> & { src: string }) | undefined, imageAlt?: string | undefined, imageRemovable?: boolean | undefined, index?: number, onImageClick?: ({ alt, height, src, width }: { alt: string, height: number, src: string, width: number }) => void, pickedAny?: boolean | undefined, question: string, time: number, thumbnail?: boolean }} props */
export function QuestionHeader({
  askedAt,
  edit,
  image,
  imageAlt,
  imageRemovable,
  index,
  onImageClick,
  pickedAny,
  question,
  thumbnail,
  time
}) {
  const i18n = useI18n();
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
          { class: "flex justify-center mb-4" },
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
            i18n.gettext("Question %1", index + 1)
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
      ? [
          fieldset(
            { class: "fieldset w-full", key: "image" },
            label(
              { class: "fieldset-legend", for: "image" },
              i18n.gettext("Photo")
            ),
            input({
              accept: "image/gif,image/jpeg,image/png,image/webp",
              class: "file-input w-full",
              id: "image",
              name: "image",
              type: "file"
            })
          ),
          fieldset(
            { class: "fieldset w-full", key: "imageAlt" },
            label(
              { class: "fieldset-legend", for: "imageAlt" },
              i18n.gettext("Photo description")
            ),
            input({
              class: "input w-full",
              defaultValue: imageAlt ?? "",
              id: "imageAlt",
              name: "imageAlt"
            })
          ),
          imageRemovable &&
            label(
              { class: "label", for: "removeImage", key: "removeImage" },
              input({
                class: "checkbox checkbox-neutral",
                id: "removeImage",
                name: "removeImage",
                type: "checkbox",
                value: "1"
              }),
              i18n.gettext("Remove photo")
            )
        ]
      : undefined,

    edit
      ? fieldset(
          { class: "fieldset" },
          label(
            { class: "fieldset-legend justify-center -mb-4 w-full" },
            i18n.gettext("Time")
          ),
          div(
            { class: "flex gap-2" },
            [
              { text: i18n.ngettext("%1 s", "%1 s", 10, 10), value: 10e3 },
              { text: i18n.ngettext("%1 s", "%1 s", 20, 20), value: 20e3 },
              { text: i18n.ngettext("%1 min", "%1 min", 1, 1), value: 60e3 },
              { text: i18n.ngettext("%1 min", "%1 min", 2, 2), value: 120e3 }
            ].map(({ text, value }) =>
              p(
                { key: value },
                label(
                  { class: "label p-4" },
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
          { class: "my-2 dark:text-base-100 text-center" },
          pickedAny
            ? i18n.gettext("Waiting for next question...")
            : askedAt
              ? askedAt + time <= now
                ? i18n.gettext("No time left")
                : (() => {
                    const value = Math.floor((askedAt + time - now) / 1e3);
                    return i18n.ngettext("%1 s", "%1 s", value, value);
                  })()
              : (() => {
                  const value = Math.floor(time / 1e3);
                  return i18n.ngettext("%1 s", "%1 s", value, value);
                })()
        )
  );
}

/** @param {{ image: import("valibot").InferInput<typeof import("./db/schema.js").Image> | undefined, i18n: ReturnType<import("evikit").useI18n> }} props */
export function questionImageOrFavicon({ i18n, image }) {
  const src = image ? `/storage/${image.storageId}` : "/static/favicon.svg";
  if (!image) {
    image = {
      alt: i18n.gettext(
        "One big monitor and three small monitors connected to each other."
      ),
      createdAt: 0,
      height: 400,
      id: "",
      storageId: "",
      width: 400
    };
  }
  return { ...image, src };
}

export const questionChoice = "grid grid-cols-1 md:grid-cols-2 gap-4";

import classNames from "classnames";
import {
  button,
  circle,
  fieldset,
  input,
  label,
  path,
  span,
  svg,
  title,
  useI18n
} from "evikit";
import { Fragment, h } from "preact";

/** @param {{ answer: string, busy?: boolean, correct: number | undefined, dimmed?: boolean, disabled?: boolean, edit?: boolean, index: number, onClick?: () => void, picked?: boolean, thumbnail?: boolean }} props */
export function Pick({
  answer,
  busy,
  correct,
  dimmed,
  disabled,
  edit,
  index,
  onClick,
  picked,
  thumbnail
}) {
  const i18n = useI18n();

  const shape = h(
    Fragment,
    null,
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
      )
  );

  if (edit) {
    return fieldset(
      { class: "fieldset pick-edit" },
      label(
        {
          class: classNames(
            "fieldset-legend",
            !index && "text-error",
            index == 1 && "text-info",
            index == 2 && "text-warning",
            index == 3 && "text-success"
          ),
          for: `answer${index}`
        },
        shape
      ),
      input({
        class: "input w-full",
        defaultValue: answer,
        id: `answer${index}`,
        name: "answer",
        placeholder: i18n.gettext("Answer %1", index + 1)
      }),

      label(
        { class: "check-row", for: `correct${index}` },
        input({
          class: "checkbox checkbox-neutral",
          defaultChecked: !!correct,
          id: `correct${index}`,
          name: "correct",
          type: "checkbox",
          value: index.toString()
        }),
        span(null, i18n.gettext("Correct"))
      )
    );
  }

  return button(
    {
      class: classNames(
        "btn pick-tile",
        !index && "btn-error",
        index == 1 && "btn-info",
        index == 2 && "btn-warning",
        index == 3 && "btn-success",
        thumbnail && "pick-thumb",
        busy && "btn-disabled",
        disabled && "btn-disabled",
        picked && "ring-4 ring-base-content",
        correct === 1 && "is-correct",
        correct === 0 && "is-wrong",
        dimmed && "is-dim",
        "h-auto",
        "p-4",
        "w-full"
      ),
      onClick: () => {
        if (!busy && !disabled && onClick) onClick();
      }
    },
    shape,

    span({
      class: "pick-label",
      dangerouslySetInnerHTML: { __html: answer }
    }),

    correct === 1 &&
      h(
        Shape,
        { alt: "tick", mark: true, thumbnail, viewBox: "0 0 16 16" },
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
        { alt: "cross", mark: true, thumbnail, viewBox: "0 0 16 16" },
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

/** @param {{ alt: string, children?: import("preact").ComponentChildren, mark?: boolean, thumbnail: boolean | undefined, viewBox: string }} props */
function Shape({ alt, children, mark, thumbnail, viewBox }) {
  return span(
    {
      class: classNames(
        "pick-shape",
        mark && "pick-mark",
        thumbnail && "is-thumb"
      )
    },
    svg(
      {
        class: "h-[1em] w-[1em]",
        fill: "currentColor",
        height: 16,
        title: alt,
        viewBox,
        width: 16,
        xmlns: "http://www.w3.org/2000/svg"
      },
      title(null, alt),
      children
    )
  );
}

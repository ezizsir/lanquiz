import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { h } from "preact";

import {
  a,
  div,
  figure,
  form,
  h2,
  img,
  input,
  label,
  li,
  ol,
  p
} from "../lib/evikit/html.js";
import { useIntl } from "../lib/evikit/intl.js";
import { useApiRouteWithSamePath } from "../lib/evikit/use-api-route-with-same-path.js";
import { useEnhance } from "../lib/evikit/use-enhance.js";
import { Loading } from "../lib/loading.js";
import { questionImageOrFavicon } from "../lib/question.js";
import { defaultThemeGradient, themeStyle } from "../lib/theme.js";
import { PlayPost } from "./api/play/types.js";
import { HomeGet } from "./api/types.js";

export function HomePage() {
  const { data } = useApiRouteWithSamePath(HomeGet);
  const playPost = useEnhance({ output: PlayPost.outputs[302] });
  const intl = useIntl();
  useTitle("Lanquiz");

  const cardTitle =
    "card-title justify-center h-32 md:h-24 2xl:h-48 p-4 rounded";

  return data
    ? div(
        null,
        form(
          {
            action: "/api/play",
            class: "p-4",
            method: "POST",
            onSubmit: playPost.handleSubmit
          },
          input({
            class: "input",
            id: "playId",
            name: "playId",
            type: "hidden",
            value: data.play?.id || ""
          }),
          p(
            { class: "fieldset" },
            label(
              { class: "fieldset-legend", for: "hostPin" },
              intl.formatMessage({ id: "Game PIN: {value}" }, { value: "" })
            ),
            input({
              class: "input",
              id: "hostPin",
              name: "hostPin",
              type: "number"
            })
          ),
          p(
            { class: "mt-3" },
            h(
              "button",
              {
                class: classNames(
                  "btn btn-primary",
                  playPost.busy && "btn-disabled"
                )
              },
              intl.formatMessage({ id: "Play quiz" })
            )
          )
        ),

        div(
          { class: "p-4" },
          p({ class: "mb-2" }, intl.formatMessage({ id: "or" })),
          data.play
            ? p(
                { class: "mb-2" },
                intl.formatMessage({ id: "Continue play" }),
                ": ",
                a(
                  {
                    class: "link link-warning",
                    href: `/play/${encodeURIComponent(data.play.id)}`
                  },
                  data.play.title
                )
              )
            : undefined,
          p(
            null,
            a(
              { class: "link link-secondary", href: "/import" },
              intl.formatMessage({ id: "Import quiz" })
            )
          )
        ),
        ol(
          {
            class:
              "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6 gap-4 pt-4 px-4"
          },
          li(
            { class: "card bg-primary shadow-sm" },
            div(
              { class: "card-body justify-center text-center" },
              h2(
                { class: cardTitle },
                a(
                  { class: "link text-primary-content", href: "/create" },
                  intl.formatMessage({ id: "Create quiz" })
                )
              )
            )
          ),
          data.Quiz.sort((a, b) => b.createdAt - a.createdAt).map((quiz) =>
            li(
              {
                class: classNames(
                  "card bg-center bg-cover shadow-sm",
                  defaultThemeGradient
                ),
                key: quiz.id,
                style: themeStyle({ theme: quiz.theme })
              },
              (() => {
                const image = questionImageOrFavicon({
                  image: quiz.cover,
                  intl
                });
                return figure(
                  { class: "pt-6" },
                  img({
                    alt: image.alt,
                    class: classNames(
                      "object-contain",
                      "h-20 sm:h-40 md:h-32",
                      "w-40 sm:w-80 md:w-64"
                    ),
                    height: image.height,
                    src: image.src,
                    title: image.alt,
                    width: image.width
                  })
                );
              })(),
              div(
                { class: "card-body text-center" },
                h2(
                  { class: classNames(cardTitle, "bg-base-100 shadow-sm") },
                  a(
                    {
                      class: "link link-secondary",
                      href: `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
                    },
                    quiz.title
                  )
                ),
                p({ class: "mt-2" }, quiz.creatorUsername)
              )
            )
          )
        )
      )
    : h(Loading, null);
}

import classNames from "classnames";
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
  p,
  useApi,
  useEnhance,
  useI18n
} from "evikit";
import { useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../lib/footer.js";
import { Loading } from "../lib/loading.js";
import { questionImageOrFavicon } from "../lib/question.js";
import { defaultThemeGradient, themeStyle } from "../lib/theme.js";
import { PlayPost } from "./api/play/types.js";
import { HomeGet } from "./api/types.js";

export function HomePage() {
  const { data } = useApi(HomeGet);
  const playPost = useEnhance(PlayPost);
  const i18n = useI18n();
  useTitle("Lanquiz");

  const cardTitle =
    "flex font-semibold items-center justify-center h-32 md:h-24 p-4 rounded text-lg";

  return data
    ? div(
        { class: "p-4" },
        form(
          {
            action: "/api/play",
            class: "mb-4",
            method: "POST",
            onSubmit: playPost.onSubmit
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
              i18n.gettext("Game PIN")
            ),
            input({
              class: "input",
              id: "hostPin",
              name: "hostPin",
              type: "number"
            })
          ),
          p(
            { class: "mt-4" },
            h(
              "button",
              {
                class: classNames(
                  "btn btn-primary",
                  playPost.busy && "btn-disabled"
                )
              },
              i18n.gettext("Play quiz")
            )
          )
        ),

        div(
          { class: "my-4" },
          p({ class: "mb-2" }, i18n.gettext("or")),
          data.play
            ? p(
                { class: "mb-2" },
                i18n.gettext("Continue play"),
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
              i18n.gettext("Import quiz")
            )
          )
        ),
        ol(
          {
            class: "gap-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mt-4"
          },
          li(
            {
              class:
                "bg-primary flex items-center justify-center rounded-lg shadow-sm"
            },
            h2(
              { class: cardTitle },
              a(
                { class: "link text-primary-content", href: "/create" },
                i18n.gettext("Create quiz")
              )
            )
          ),
          data.Quiz.sort((a, b) => b.createdAt - a.createdAt).map((quiz) =>
            li(
              {
                class: classNames(
                  "bg-center bg-cover flex flex-col gap-4 p-6 rounded-lg shadow-sm text-center",
                  defaultThemeGradient
                ),
                key: quiz.id,
                style: themeStyle({ theme: quiz.theme })
              },
              (() => {
                const image = questionImageOrFavicon({
                  i18n,
                  image: quiz.cover
                });
                return figure(
                  { class: "flex justify-center" },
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
              p(null, quiz.creatorUsername)
            )
          )
        ),

        h(Footer, null)
      )
    : h(Loading, null);
}

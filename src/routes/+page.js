import classNames from "classnames";
import { h } from "preact";
import Helmet from "preact-helmet";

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
} from "../lib/html.js";
import { getLang } from "../lib/lang.js";
import { Loading } from "../lib/loading.js";
import { defaultThemeGradient, themeStyle } from "../lib/theme.js";
import { useApiRouteWithSamePath } from "../lib/use-api-route-with-same-path.js";
import { apiGetOutput } from "./api/$types.js";

export function HomePage() {
  const { data, params } = useApiRouteWithSamePath({ schema: apiGetOutput });
  const t = getLang(params.lang);

  return data
    ? div(
        null,
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title: `${t("Quiz list")} - Lanquiz`
        }),

        form(
          {
            action: `/${encodeURIComponent(params.lang)}/api/play`,
            class: "p-4",
            method: "POST"
          },
          p(
            { class: "fieldset" },
            label(
              { class: "fieldset-legend", for: "hostPin" },
              t("Game PIN: {pin}", { pin: "" })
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
            h("button", { class: "btn btn-primary" }, t("Play quiz"))
          )
        ),

        div(
          { class: "p-4" },
          p(null, t("or")),
          p(
            null,
            a(
              {
                class: "link link-secondary",
                href: `/${encodeURIComponent(params.lang)}/import`
              },
              t("Import quiz")
            )
          )
        ),
        ol(
          {
            class:
              "grid grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6 gap-4 pt-4 px-4"
          },
          data.Quiz.sort((a, b) => a.createdAt - b.createdAt).map((quiz) =>
            li(
              {
                class: classNames(
                  "card bg-center bg-cover shadow-sm",
                  defaultThemeGradient
                ),
                key: quiz.id,
                style: themeStyle({ Content: data.Content, theme: quiz.theme })
              },
              (() => {
                const cover = quiz.cover;
                return cover
                  ? data.Content.filter(
                      ({ imageId }) => imageId == cover.id
                    ).map((content) =>
                      figure(
                        { class: "pt-6", key: content.imageId },
                        img({
                          alt: cover.alt,
                          class: classNames(
                            "object-contain",
                            "h-20 sm:h-40 md:h-32",
                            "w-40 sm:w-80 md:w-64"
                          ),
                          height: cover.height,
                          src: `data:image/png;base64,${content.base64}`,
                          title: cover.alt,
                          width: cover.width
                        })
                      )
                    )
                  : undefined;
              })(),
              div(
                { class: "card-body text-center" },
                h2(
                  {
                    class:
                      "card-title bg-base-100 justify-center p-4 rounded shadow-sm"
                  },
                  a(
                    {
                      class: "link link-secondary",
                      href: `/${encodeURIComponent(params.lang)}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
                    },
                    quiz.title
                  )
                ),
                p(null, quiz.creatorUsername)
              )
            )
          )
        )
      )
    : h(Loading, null);
}

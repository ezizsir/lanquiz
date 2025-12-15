import { h } from "preact";
import Helmet from "preact-helmet";

import { a, div, form, input, label, li, ol, p } from "../lib/html.js";
import { getLang } from "../lib/lang.js";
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
            method: "POST"
          },
          p(
            null,
            label({ for: "hostPin" }, t("Game PIN: {pin}", { pin: "" })),
            input({ id: "hostPin", name: "hostPin", type: "number" })
          ),
          p(null, h("button", null, t("Play quiz")))
        ),

        p(null, t("or")),
        p(
          null,
          a(
            { href: `/${encodeURIComponent(params.lang)}/import` },
            t("Import quiz")
          )
        ),
        ol(
          null,
          data.Quiz.sort((a, b) => a.createdAt - b.createdAt).map((quiz) =>
            li(
              { key: quiz.id },
              a(
                {
                  href: `/${encodeURIComponent(params.lang)}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
                },
                quiz.title
              ),
              ` ${quiz.creatorUsername}`
            )
          )
        )
      )
    : div(null, "...");
}

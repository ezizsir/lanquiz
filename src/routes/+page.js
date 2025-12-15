import { h } from "preact";
import Helmet from "preact-helmet";

import { getLang } from "../lib/lang.js";
import { useApiRouteWithSamePath } from "../lib/use-api-route-with-same-path.js";
import { apiGetOutput } from "./api/$types.js";

export function HomePage() {
  const { data, params } = useApiRouteWithSamePath({ schema: apiGetOutput });
  const t = getLang(params.lang);

  return data
    ? h(
        "div",
        null,
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title: `${t("Quiz list")} - Lanquiz`,
        }),

        h(
          "form",
          {
            action: `/${encodeURIComponent(params.lang)}/api/play`,
            method: "POST",
          },
          h(
            "p",
            null,
            h("label", { for: "hostPin" }, t("Game PIN: {pin}", { pin: "" })),
            h("input", { id: "hostPin", name: "hostPin", type: "number" }),
          ),
          h("p", null, h("button", null, t("Play quiz"))),
        ),

        h("p", null, t("or")),
        h(
          "p",
          null,
          h(
            "a",
            { href: `/${encodeURIComponent(params.lang)}/import` },
            t("Import quiz"),
          ),
        ),
        h(
          "ol",
          null,
          data.Quiz.sort((a, b) => a.createdAt - b.createdAt).map((quiz) =>
            h(
              "li",
              { key: quiz.id },
              h(
                "a",
                {
                  href: `/${encodeURIComponent(params.lang)}/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`,
                },
                quiz.title,
              ),
              ` ${quiz.creatorUsername}`,
            ),
          ),
        ),
      )
    : h("div", null, "...");
}

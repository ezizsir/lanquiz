import "./+page.css";
import { h } from "preact";
import Helmet from "preact-helmet";

import { getLang } from "../../../../lib/lang.js";
import { useApiRouteWithSamePath } from "../../../../lib/use-api-route-with-same-path.js";
import { apiDetailsSlugIdGetOutput } from "../../../api/details/[slug]/[id]/$types.js";

export function DetailsSlugIdPage() {
  const { data, params } = useApiRouteWithSamePath({
    schema: apiDetailsSlugIdGetOutput,
  });
  const t = getLang(params.lang);

  return data
    ? h(
        "div",
        null,
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title: data.quiz.title,
        }),
        h(
          "p",
          null,
          h(
            "a",
            { href: `/${encodeURIComponent(params.lang)}` },
            t("Quiz list"),
          ),
        ),
        h("h1", null, data.quiz.title),
        h("p", null, data.quiz.description),
        h(
          "p",
          null,
          data.quiz.creatorUsername,
          " ",
          new Date(data.quiz.createdAt).toLocaleDateString(),
        ),

        (() => {
          const theme = data.quiz.theme;
          return theme
            ? data.Content.filter(({ imageId }) => imageId == theme.id).map(
                (content) =>
                  h(
                    "p",
                    { key: content.imageId },
                    h("img", {
                      alt: theme.alt,
                      height: theme.height || 200,
                      src: `data:image/png;base64,${content.base64}`,
                      title: theme.alt,
                      width: theme.width || 300,
                    }),
                  ),
              )
            : undefined;
        })(),

        (() => {
          const cover = data.quiz.cover;
          return cover
            ? data.Content.filter(({ imageId }) => imageId == cover.id).map(
                (content) =>
                  h(
                    "p",
                    { key: content.imageId },
                    h("img", {
                      alt: cover.alt,
                      height: cover.height,
                      src: `data:image/png;base64,${content.base64}`,
                      title: cover.alt,
                      width: cover.width,
                    }),
                  ),
              )
            : undefined;
        })(),

        h(
          "ol",
          { class: "questions" },
          data.quiz.Question.sort((a, b) => a.priority - b.priority).map(
            (question) =>
              h(
                "li",
                { key: question.id },
                h("h2", null, question.question),
                h(
                  "p",
                  null,
                  t("{value} s", { value: Math.floor(question.time / 1000) }),
                ),
                (() => {
                  const image = question.Image;
                  return image
                    ? data.Content.filter(
                        ({ imageId }) => imageId == image.id,
                      ).map((content) =>
                        h(
                          "p",
                          { key: content.imageId },
                          h("img", {
                            alt: image.alt,
                            height: image.height,
                            src: `data:image/png;base64,${content.base64}`,
                            title: image.alt,
                            width: image.width,
                          }),
                        ),
                      )
                    : undefined;
                })(),
                h(
                  "ol",
                  { class: "choices" },
                  question.Choice.sort((a, b) => a.priority - b.priority).map(
                    (choice) =>
                      h(
                        "li",
                        { key: choice.id },
                        h(
                          "h3",
                          null,
                          choice.answer,
                          choice.correct
                            ? h("span", { class: "correct" }, " ✅")
                            : undefined,
                        ),
                      ),
                  ),
                ),
              ),
          ),
        ),
        h(
          "form",
          {
            action: `/${encodeURIComponent(params.lang)}/api/details/${params.slug}/${params.id}/host`,
            method: "POST",
          },
          h("p", null, h("button", null, t("Host quiz"))),
        ),
      )
    : h("h1", null, "...");
}

import "./+page.css";
import { h } from "preact";
import Helmet from "preact-helmet";

import {
  a,
  button,
  div,
  form,
  h1,
  h2,
  h3,
  img,
  li,
  ol,
  p,
  span
} from "../../../../lib/html.js";
import { getLang } from "../../../../lib/lang.js";
import { useApiRouteWithSamePath } from "../../../../lib/use-api-route-with-same-path.js";
import { apiDetailsSlugIdGetOutput } from "../../../api/details/[slug]/[id]/$types.js";

export function DetailsSlugIdPage() {
  const { data, params } = useApiRouteWithSamePath({
    schema: apiDetailsSlugIdGetOutput
  });
  const t = getLang(params.lang);

  return data
    ? div(
        null,
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title: data.quiz.title
        }),
        p(
          null,
          a({ href: `/${encodeURIComponent(params.lang)}` }, t("Quiz list"))
        ),
        h1(null, data.quiz.title),
        p(null, data.quiz.description),
        p(
          null,
          data.quiz.creatorUsername,
          " ",
          new Date(data.quiz.createdAt).toLocaleDateString()
        ),

        (() => {
          const theme = data.quiz.theme;
          return theme
            ? data.Content.filter(({ imageId }) => imageId == theme.id).map(
                (content) =>
                  p(
                    { key: content.imageId },
                    img({
                      alt: theme.alt,
                      height: theme.height || 200,
                      src: `data:image/png;base64,${content.base64}`,
                      title: theme.alt,
                      width: theme.width || 300
                    })
                  )
              )
            : undefined;
        })(),

        (() => {
          const cover = data.quiz.cover;
          return cover
            ? data.Content.filter(({ imageId }) => imageId == cover.id).map(
                (content) =>
                  p(
                    { key: content.imageId },
                    img({
                      alt: cover.alt,
                      height: cover.height,
                      src: `data:image/png;base64,${content.base64}`,
                      title: cover.alt,
                      width: cover.width
                    })
                  )
              )
            : undefined;
        })(),

        ol(
          { class: "questions" },
          data.quiz.Question.sort((a, b) => a.priority - b.priority).map(
            (question) =>
              li(
                { key: question.id },
                h2(null, question.question),
                p(
                  null,
                  t("{value} s", { value: Math.floor(question.time / 1000) })
                ),
                (() => {
                  const image = question.Image;
                  return image
                    ? data.Content.filter(
                        ({ imageId }) => imageId == image.id
                      ).map((content) =>
                        p(
                          { key: content.imageId },
                          img({
                            alt: image.alt,
                            height: image.height,
                            src: `data:image/png;base64,${content.base64}`,
                            title: image.alt,
                            width: image.width
                          })
                        )
                      )
                    : undefined;
                })(),
                ol(
                  { class: "choices" },
                  question.Choice.sort((a, b) => a.priority - b.priority).map(
                    (choice) =>
                      li(
                        { key: choice.id },
                        h3(
                          null,
                          choice.answer,
                          choice.correct
                            ? span({ class: "correct" }, " ✅")
                            : undefined
                        )
                      )
                  )
                )
              )
          )
        ),
        form(
          {
            action: `/${encodeURIComponent(params.lang)}/api/details/${params.slug}/${params.id}/host`,
            method: "POST"
          },
          p(null, button(null, t("Host quiz")))
        )
      )
    : h1(null, "...");
}

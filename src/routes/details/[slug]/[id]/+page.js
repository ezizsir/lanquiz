import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { h } from "preact";

import { BigImageDialog, useBigImage } from "../../../../lib/big-image.js";
import {
  a,
  button,
  div,
  form,
  h1,
  header,
  li,
  ol,
  p
} from "../../../../lib/html.js";
import { useIntl } from "../../../../lib/intl.js";
import { Loading } from "../../../../lib/loading.js";
import { Pick } from "../../../../lib/pick.js";
import { questionHeader } from "../../../../lib/question.js";
import { defaultThemeGradient, themeStyle } from "../../../../lib/theme.js";
import { useApiRouteWithSamePath } from "../../../../lib/use-api-route-with-same-path.js";
import { apiDetailsSlugIdGetOutput } from "../../../api/details/[slug]/[id]/$types.js";
import { ErrorPage } from "../../../error/+page.js";

export function DetailsSlugIdPage() {
  const { data, error, params } = useApiRouteWithSamePath({
    schema: apiDetailsSlugIdGetOutput
  });
  const intl = useIntl();
  const { bigImage, setBigImage } = useBigImage();
  useTitle(data?.quiz.title || "...");

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return data
    ? div(
        { class: "px-4" },
        header(
          { class: "mt-4" },
          p(
            null,
            a(
              {
                class: "link link-secondary",
                href: `/`
              },
              intl.formatMessage({ id: "Quiz list" })
            )
          ),
          h1({ class: "font-semibold py-4 text-4xl" }, data.quiz.title),
          data.quiz.description
            ? p({ class: "mb-4" }, data.quiz.description)
            : undefined,
          p(
            null,
            data.quiz.creatorUsername,
            " ",
            new Date(data.quiz.createdAt).toLocaleDateString()
          )
        ),

        ol(
          {
            class:
              "gap-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 questions mt-4"
          },
          data.quiz.Question.sort((a, b) => a.priority - b.priority).map(
            (question) =>
              li(
                {
                  class: classNames(
                    "card bg-center bg-cover shadow-sm",
                    defaultThemeGradient
                  ),
                  key: question.id,
                  style: themeStyle({
                    Content: data.Content,
                    theme: data.quiz.theme
                  })
                },
                div(
                  { class: "card-body items-center text-center" },
                  questionHeader({
                    Content: data.Content,
                    image: question.Image || data.quiz.cover,
                    onImageClick: setBigImage,
                    question: question.question,
                    thumbnail: true,
                    time: question.time
                  }),
                  ol(
                    {
                      class:
                        "card-actions grid grid-cols-1 md:grid-cols-2 gap-2 w-full"
                    },
                    question.Choice.sort((a, b) => a.priority - b.priority).map(
                      (choice, index) =>
                        li(
                          { key: choice.id },
                          h(Pick, {
                            answer: choice.answer,
                            index,
                            onclick: () => {
                              alert(choice.correct ? "✅" : "❌");
                            },
                            thumbnail: true
                          })
                        )
                    )
                  )
                )
              )
          )
        ),
        form(
          {
            action: `/api/details/${params.slug}/${params.id}/host`,
            method: "POST"
          },
          p(
            { class: "mt-4" },
            button(
              { class: "btn btn-primary" },
              intl.formatMessage({ id: "Host quiz" })
            )
          )
        ),

        h(BigImageDialog, { bigImage, setBigImage })
      )
    : h(Loading, null);
}

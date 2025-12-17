import classNames from "classnames";
import { Fragment, h } from "preact";
import Helmet from "preact-helmet";
import { useEffect } from "preact/hooks";

import { a, button, div, form, h1, li, ol, p } from "../../../lib/html.js";
import { getLang } from "../../../lib/lang.js";
import { Loading } from "../../../lib/loading.js";
import { Pick } from "../../../lib/pick.js";
import { questionChoice, questionHeader } from "../../../lib/question.js";
import { Score } from "../../../lib/score.js";
import { defaultThemeGradient, themeStyle } from "../../../lib/theme.js";
import { useApiRouteWithSamePath } from "../../../lib/use-api-route-with-same-path.js";
import { useEnhance } from "../../../lib/use-enhance.js";
import { apiHostPinGetOutput } from "../../api/host/[pin]/$types.js";

export function HostPinPage() {
  const { data, params, refresh } = useApiRouteWithSamePath({
    schema: apiHostPinGetOutput
  });
  const ask = useEnhance({ refresh });
  const t = getLang(params.lang);

  useEffect(() => {
    let length = 0;
    let isFetching = false;
    const interval = setInterval(async () => {
      if (!isFetching) {
        isFetching = true;
        let text;
        try {
          text = await (
            await fetch(`/${encodeURIComponent(params.lang)}/api/all-hosts`)
          ).text();
        } finally {
          isFetching = false;
        }
        if (text) {
          const newLength = text.length;
          if (newLength != length) {
            length = newLength;
            refresh();
          }
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const question = data?.host.question;
  const finished =
    question &&
    (question.expired || !question.unanswered) &&
    !data?.unasked.length;

  const next = data
    ? form(
        {
          action: `/${encodeURIComponent(params.lang)}/api/host/${encodeURIComponent(params.pin)}/ask`,
          method: "POST",
          onsubmit: ask.handleSubmit
        },
        button(
          {
            class: classNames("btn btn-primary", ask.busy && "btn-disabled"),
            onsubmit: () => {
              if (ask.busy) return false;
            }
          },
          data.unasked.length == data.quiz.Question.length
            ? t("Start quiz")
            : t("Next question")
        )
      )
    : undefined;

  return data
    ? div(
        {
          class: classNames(
            "bg-center bg-cover card min-h-screen rounded-none shadow-sm",
            defaultThemeGradient
          ),
          style: themeStyle({ Content: data.Content, theme: data.quiz.theme })
        },
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title: finished ? t("Quiz finished") : data.quiz.title
        }),

        !data.unasked.length &&
          question &&
          (question.expired || !question.unanswered)
          ? div(
              { class: "mt-4 px-4" },
              p(
                { class: "mb-2" },
                a(
                  {
                    class: "link",
                    href: `/${encodeURIComponent(params.lang)}`
                  },
                  t("Quiz list")
                )
              ),
              h1({ class: "text-3xl 2xl:text-5xl" }, t("Quiz finished"))
            )
          : undefined,

        data.unasked.length == data.quiz.Question.length
          ? div(
              { class: "bg-base-100 card mx-4 mt-4 shadow-sm" },
              div(
                { class: "card-body" },
                h1(
                  { class: "mb-4 text-5xl" },
                  t("Game PIN: {pin}", { pin: data.host.pin })
                ),
                data.unasked.length ? next : "🤔"
              )
            )
          : undefined,

        question &&
          (question.expired || !question.unanswered) &&
          data.unasked.length
          ? div(
              {
                class: classNames(
                  "card-body",
                  data.unasked.length != data.quiz.Question.length &&
                    "justify-center"
                )
              },
              data.unasked.length ? next : undefined
            )
          : undefined,

        question
          ? div(
              {
                class: "card-body items-center text-center",
                key: question.id
              },
              finished
                ? undefined
                : h(
                    Fragment,
                    null,
                    questionHeader({
                      Content: data.Content,
                      image:
                        question.expired || !question.unanswered
                          ? undefined
                          : question.Image || data.quiz.cover,
                      question: question.question,
                      time: t("{value} s", {
                        value: Math.floor(question.time / 1000)
                      })
                    }),

                    ol(
                      { class: questionChoice },
                      question.Choice.sort(
                        (a, b) => a.priority - b.priority
                      ).map((choice, index) =>
                        li(
                          { key: choice.id },
                          h(Pick, {
                            answer: choice.answer,
                            correct:
                              question.expired || !question.unanswered
                                ? choice.correct
                                : undefined,
                            index,
                            onclick: () => {
                              alert(choice.correct ? "✅" : "❌");
                            }
                          })
                        )
                      )
                    )
                  ),

              question.expired || !question.unanswered
                ? div(
                    { class: "card-body items-center px-4 text-center" },
                    h(Score, { Play: data.host.Play })
                  )
                : undefined
            )
          : undefined
      )
    : h(Loading, null);
}

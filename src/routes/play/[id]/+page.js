import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect } from "preact/hooks";

import { BigImageDialog, useBigImage } from "../../../lib/big-image.js";
import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  input,
  label,
  li,
  ol,
  p
} from "../../../lib/html.js";
import { useIntl } from "../../../lib/intl.js";
import { Loading } from "../../../lib/loading.js";
import { Pick } from "../../../lib/pick.js";
import { questionChoice, questionHeader } from "../../../lib/question.js";
import { Score } from "../../../lib/score.js";
import { defaultThemeGradient, themeStyle } from "../../../lib/theme.js";
import { useApiRouteWithSamePath } from "../../../lib/use-api-route-with-same-path.js";
import { useEnhance } from "../../../lib/use-enhance.js";
import { apiPlayIdGetOutput } from "../../api/play/[id]/$types.js";
import { ErrorPage } from "../../error/+page.js";

export function PlayIdPage() {
  const { data, error, params, refresh } = useApiRouteWithSamePath({
    schema: apiPlayIdGetOutput
  });
  const pick = useEnhance({ refresh });
  const user = useEnhance({ refresh });
  const intl = useIntl();
  const { bigImage, setBigImage } = useBigImage();

  useEffect(() => {
    let length = 0;
    let isFetching = false;
    const interval = setInterval(async () => {
      if (!isFetching) {
        isFetching = true;
        let text;
        try {
          text = await (await fetch(`/api/all-hosts`)).text();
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
  const ask = data?.host.Ask.find(
    ({ questionId }) => questionId == question?.id
  );
  const finished =
    question &&
    (question.expired || !question.unanswered) &&
    !data?.unasked.length;

  useTitle(
    finished
      ? intl.formatMessage({ id: "Quiz finished" })
      : data?.quiz.title || "..."
  );

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return data
    ? div(
        {
          class: classNames(
            "bg-center bg-cover card min-h-screen rounded-none shadow-sm",
            defaultThemeGradient
          ),
          style: themeStyle({ Content: data.Content, theme: data.quiz.theme })
        },
        finished
          ? div(
              { class: "mt-4 px-4" },
              p(
                { class: "mb-2" },
                a(
                  {
                    class: "link",
                    href: `/`
                  },
                  intl.formatMessage({ id: "Quiz list" })
                )
              ),
              h1(
                { class: "text-3xl" },
                intl.formatMessage({ id: "Quiz finished" })
              )
            )
          : undefined,

        data.unasked.length == data.quiz.Question.length
          ? form(
              {
                action: `/api/play/${encodeURIComponent(params.id)}/user`,
                class: "bg-base-100 card mt-4 mx-4 shadow-sm",
                method: "POST",
                onsubmit: user.handleSubmit
              },
              div(
                { class: "card-body" },
                p(null, data.user.emoji),
                h(
                  Fragment,
                  null,
                  fieldset(
                    { class: "fieldset" },
                    label(
                      { class: "fieldset-legend", for: "nick" },
                      intl.formatMessage({ id: "Nick" })
                    ),
                    input({
                      class: "input",
                      id: "nick",
                      name: "nick",
                      value: data.user.nick
                    })
                  ),
                  p(
                    null,
                    button(
                      {
                        class: classNames(
                          "btn btn-primary mt-3",
                          user.busy && "btn-disabled"
                        ),
                        onclick: () => {
                          if (user.busy) return false;
                        }
                      },
                      intl.formatMessage({ id: "Save" })
                    )
                  )
                )
              )
            )
          : undefined,

        data.unasked.length != data.quiz.Question.length && finished
          ? form(
              {
                action: `/api/play/${encodeURIComponent(params.id)}/user`,
                class: "bg-base-100 card mt-4 mx-4 shadow-sm",
                method: "POST",
                onsubmit: user.handleSubmit
              },
              div(
                { class: "card-body" },
                p(null, data.user.emoji),
                div(
                  null,
                  p(null, data.user.nick),
                  fieldset(
                    { class: "fieldset" },
                    label(
                      { class: "fieldset-legend", for: "name" },
                      intl.formatMessage({ id: "Real name" })
                    ),
                    " ",
                    input({
                      class: "input",
                      id: "name",
                      name: "name",
                      value: data.user.name
                    }),
                    ` (${intl.formatMessage({ id: "If result is good" })})`
                  ),
                  p(
                    null,
                    button(
                      {
                        class: classNames(
                          "btn btn-primary mt-3",
                          user.busy && "btn-disabled"
                        ),
                        onsubmit: () => {
                          if (user.busy) return false;
                        }
                      },
                      intl.formatMessage({ id: "Save" })
                    )
                  )
                )
              )
            )
          : undefined,

        (!question || question.expired || !question.unanswered) &&
          data.unasked.length
          ? p(
              { class: "card-body flex-initial" },
              question
                ? intl.formatMessage({ id: "Waiting for next question..." })
                : intl.formatMessage({ id: "Waiting for question..." })
            )
          : undefined,

        question
          ? div(
              { class: "card-body items-center text-center" },
              finished
                ? undefined
                : h(
                    Fragment,
                    null,
                    questionHeader({
                      askedAt: ask?.createdAt,
                      Content: data.Content,
                      image:
                        question.expired || !question.unanswered
                          ? undefined
                          : question.Image || data.quiz.cover,
                      onImageClick: setBigImage,
                      question: question.question,
                      time: question.time
                    }),

                    ol(
                      { class: questionChoice },
                      question.Choice.sort(
                        (a, b) => a.priority - b.priority
                      ).map((choice, index) =>
                        li(
                          { key: choice.id },
                          form(
                            {
                              action: `/api/play/${params.id}/pick`,
                              method: "POST",
                              onsubmit: pick.handleSubmit
                            },
                            input({
                              name: "choiceId",
                              type: "hidden",
                              value: choice.id
                            }),
                            h(Pick, {
                              answer: choice.answer,
                              busy: pick.busy,
                              correct: (() => {
                                const play = data.host.Play.find(
                                  ({ userId }) => userId == data.user.id
                                );
                                const pickedAny = play?.Pick.some(
                                  ({ choiceId }) =>
                                    question.Choice.some(
                                      ({ id }) => id == choiceId
                                    )
                                );
                                const pickedCurrent = play?.Pick.some(
                                  ({ choiceId }) => choiceId == choice.id
                                );
                                return pickedCurrent ||
                                  ((pickedAny || question.expired) &&
                                    choice.correct)
                                  ? choice.correct
                                  : undefined;
                              })(),
                              index
                            })
                          )
                        )
                      )
                    )
                  ),

              question.expired || !question.unanswered
                ? h(Score, { Play: data.host.Play, user: data.user })
                : undefined
            )
          : undefined,

        h(BigImageDialog, { bigImage, setBigImage })
      )
    : h(Loading, null);
}

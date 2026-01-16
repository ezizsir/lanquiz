import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect } from "preact/hooks";

import { BigImageDialog, useBigImage } from "../../../lib/big-image.js";
import {
  a,
  button,
  div,
  form,
  h1,
  li,
  ol,
  p
} from "../../../lib/evikit/html.js";
import { useIntl } from "../../../lib/evikit/intl.js";
import { useQueryClient } from "../../../lib/evikit/query.js";
import { useApiRouteWithSamePath } from "../../../lib/evikit/use-api-route-with-same-path.js";
import { useEnhance } from "../../../lib/evikit/use-enhance.js";
import { Loading } from "../../../lib/loading.js";
import { Pick } from "../../../lib/pick.js";
import {
  questionChoice,
  QuestionHeader,
  questionImageOrFavicon
} from "../../../lib/question.js";
import { Score } from "../../../lib/score.js";
import { defaultThemeGradient, themeStyle } from "../../../lib/theme.js";
import { HostPinAskPost } from "../../api/host/[pin]/ask/types.js";
import { HostPinGet } from "../../api/host/[pin]/types.js";

export function HostPinPage() {
  const { data } = useApiRouteWithSamePath(HostPinGet);
  const queryClient = useQueryClient();
  const askPost = useEnhance(HostPinAskPost);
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
          text = await (await fetch(`${location.origin}/api/all-hosts`)).text();
        } finally {
          isFetching = false;
        }
        if (text) {
          const newLength = text.length;
          if (newLength != length) {
            length = newLength;
            queryClient.invalidateQueries();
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

  const next = data
    ? form(
        {
          action: `/api/host/${encodeURIComponent(data.host.pin)}/ask`,
          method: "POST",
          onSubmit: askPost.onSubmit
        },
        button(
          {
            class: classNames("btn btn-primary", askPost.busy && "btn-disabled")
          },
          data.unasked.length == data.quiz.Question.length
            ? intl.formatMessage({ id: "Start quiz" })
            : intl.formatMessage({ id: "Next question" })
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
          style: themeStyle({ theme: data.quiz.theme })
        },
        finished && question && (question.expired || !question.unanswered)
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
                { class: "text-3xl 2xl:text-5xl" },
                intl.formatMessage({ id: "Quiz finished" })
              )
            )
          : undefined,

        data.unasked.length == data.quiz.Question.length
          ? div(
              { class: "bg-base-100 card mx-4 mt-4 shadow-sm" },
              div(
                { class: "card-body" },
                h1(
                  { class: "mb-4 text-5xl" },
                  intl.formatMessage(
                    { id: "Game PIN: {value}" },
                    { value: data.host.pin }
                  )
                ),
                data.unasked.length
                  ? h(
                      Fragment,
                      null,
                      data.host.Play.length ? next : undefined,
                      h(
                        "p",
                        { class: data.host.Play.length ? "mt-4" : undefined },
                        intl.formatMessage({ id: "Waiting for players..." })
                      )
                    )
                  : "🤔"
              )
            )
          : undefined,

        question &&
          (question.expired || !question.unanswered) &&
          data.unasked.length
          ? div(
              {
                class: classNames(
                  "card-body flex-initial",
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
                    h(QuestionHeader, {
                      askedAt: ask?.createdAt,
                      image:
                        question.expired || !question.unanswered
                          ? null
                          : questionImageOrFavicon({
                              image: question.Image,
                              intl
                            }),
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
                          h(Pick, {
                            answer: choice.answer,
                            correct:
                              (question.expired || !question.unanswered) &&
                              choice.correct
                                ? choice.correct
                                : undefined,
                            index,
                            onClick: () => {
                              alert(choice.correct ? "✅" : "❌");
                            }
                          })
                        )
                      )
                    )
                  ),

              question.expired || !question.unanswered
                ? h(Score, { Play: data.host.Play.slice(0, 3) })
                : undefined
            )
          : undefined,

        !question
          ? div(
              { class: "card-body items-center text-center" },
              h(Score, { all: true, Play: data.host.Play })
            )
          : undefined,

        h(BigImageDialog, { bigImage, setBigImage })
      )
    : h(Loading, null);
}

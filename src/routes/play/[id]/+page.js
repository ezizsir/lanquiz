import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect } from "preact/hooks";

import { ErrorPage } from "../../+error.js";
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
import { PlayIdPickPost } from "../../api/play/[id]/pick/types.js";
import { PlayIdGet } from "../../api/play/[id]/types.js";
import { PlayIdUserPost } from "../../api/play/[id]/user/types.js";

export function PlayIdPage() {
  const { data, error } = useApiRouteWithSamePath(PlayIdGet);
  const queryClient = useQueryClient();
  const pickPost = useEnhance(PlayIdPickPost);
  const userPost = useEnhance(PlayIdUserPost);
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

  const play = data?.host.Play.find(({ userId }) => userId == data?.user.id);
  const pickedAny = play?.Pick.some(({ choiceId }) =>
    question?.Choice.some(({ id }) => id == choiceId)
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [question?.id]);

  useTitle(
    finished
      ? intl.formatMessage({ id: "Quiz finished" })
      : data?.quiz.title || "..."
  );

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return data && play
    ? div(
        {
          class: classNames(
            "bg-center bg-cover card min-h-screen rounded-none shadow-sm",
            defaultThemeGradient
          ),
          style: themeStyle({ theme: data.quiz.theme })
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
                action: `/api/play/${encodeURIComponent(play.id)}/user`,
                class: "bg-base-100 card mt-4 mx-4 shadow-sm",
                method: "POST",
                onSubmit: userPost.onSubmit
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
                      value: data.user.nick || ""
                    })
                  ),
                  p(
                    null,
                    button(
                      {
                        class: classNames(
                          "btn btn-primary mt-3",
                          userPost.busy && "btn-disabled"
                        )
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
                action: `/api/play/${encodeURIComponent(play.id)}/user`,
                class: "bg-base-100 card mt-4 mx-4 shadow-sm",
                method: "POST",
                onSubmit: userPost.onSubmit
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
                      value: data.user.name || ""
                    }),
                    ` (${intl.formatMessage({ id: "If result is good" })})`
                  ),
                  p(
                    null,
                    button(
                      {
                        class: classNames(
                          "btn btn-primary mt-3",
                          userPost.busy && "btn-disabled"
                        )
                      },
                      intl.formatMessage({ id: "Save" })
                    )
                  )
                )
              )
            )
          : undefined,

        !question && data.unasked.length
          ? p(
              { class: "card-body flex-initial" },
              intl.formatMessage({ id: "Waiting for question..." })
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
                      pickedAny,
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
                              action: `/api/play/${encodeURIComponent(play.id)}/pick`,
                              method: "POST",
                              onSubmit: pickPost.onSubmit
                            },
                            input({
                              name: "choiceId",
                              type: "hidden",
                              value: choice.id
                            }),
                            h(Pick, {
                              answer: choice.answer,
                              busy: pickPost.busy,
                              correct: (() => {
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

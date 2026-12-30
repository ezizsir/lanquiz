import classNames from "classnames";
import {
  a,
  b,
  button,
  div,
  form,
  h1,
  li,
  ol,
  p,
  useApi,
  useEnhance,
  useI18n
} from "evikit";
import { useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

import { BigImageDialog, useBigImage } from "../../../lib/big-image.js";
import { Footer } from "../../../lib/footer.js";
import { Loading } from "../../../lib/loading.js";
import { Pick } from "../../../lib/pick.js";
import { QrCode } from "../../../lib/qr.js";
import {
  questionChoice,
  QuestionHeader,
  questionImageOrFavicon
} from "../../../lib/question.js";
import { Score } from "../../../lib/score.js";
import { defaultThemeGradient, themeStyle } from "../../../lib/theme.js";
import { HostPinAskPost } from "../../api/host/[pin]/ask/types.js";
import { HostPinRevealPost } from "../../api/host/[pin]/reveal/types.js";
import { HostPinGet } from "../../api/host/[pin]/types.js";

export function HostPinPage() {
  const { data } = useApi(HostPinGet);
  const askPost = useEnhance(HostPinAskPost);
  const revealPost = useEnhance(HostPinRevealPost);
  const i18n = useI18n();
  const { bigImage, setBigImage } = useBigImage();

  const question = data?.host.question;
  const ask = data?.host.Ask.find(
    ({ questionId }) => questionId == question?.id
  );
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1e3);
    return () => clearInterval(interval);
  }, []);
  const expired = !!(
    question &&
    (question.expired || (ask && ask.createdAt + question.time <= now))
  );
  const revealed = !!(
    question &&
    (expired || ask?.revealedAt || !question.unanswered)
  );
  const finished = question && revealed && !data?.unasked.length;
  const joinUrl = data
    ? `${data.origin}/join/${encodeURIComponent(data.host.pin)}`
    : "";

  useTitle(
    finished ? i18n.gettext("Quiz finished") : data?.quiz.title || "..."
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
            ? i18n.gettext("Start quiz")
            : i18n.gettext("Next question")
        )
      )
    : undefined;

  return data
    ? div(
        {
          class: classNames(
            "bg-center bg-cover min-h-screen shadow-sm p-4",
            defaultThemeGradient
          ),
          style: themeStyle({ theme: data.quiz.theme })
        },
        finished && question && revealed
          ? h(
              Fragment,
              null,
              p(
                { class: "mb-2" },
                a({ class: "link", href: `/` }, i18n.gettext("Quiz list"))
              ),
              h1(
                { class: "text-xl lg:text-3xl" },
                i18n.gettext("Quiz finished")
              )
            )
          : undefined,

        data.unasked.length == data.quiz.Question.length
          ? div(
              { class: "bg-base-100 p-6 rounded-lg shadow-sm" },
              div(
                { class: "flex flex-col gap-6 md:flex-row md:items-center" },
                div(
                  { class: "flex-1" },
                  h1(
                    { class: "mb-4 text-xl lg:text-4xl" },
                    i18n.gettext("Game PIN") + ": ",
                    b(null, data.host.pin)
                  ),
                  data.unasked.length
                    ? h(
                        Fragment,
                        null,
                        data.host.Play.length ? next : undefined,
                        h(
                          "p",
                          { class: data.host.Play.length ? "mt-4" : undefined },
                          i18n.gettext("Waiting for players...")
                        )
                      )
                    : "🤔"
                ),
                div(
                  { class: "flex flex-col items-center gap-2 w-48" },
                  h(QrCode, { text: joinUrl }),
                  p({ class: "text-sm" }, i18n.gettext("Scan to join")),
                  a(
                    {
                      class: "link text-center text-xs break-all",
                      href: joinUrl
                    },
                    joinUrl
                  )
                )
              )
            )
          : undefined,

        question && revealed && data.unasked.length
          ? div(
              {
                class: classNames(
                  "flex mb-6",
                  data.unasked.length != data.quiz.Question.length &&
                    "justify-center"
                )
              },
              data.unasked.length ? next : undefined
            )
          : undefined,

        question && !finished
          ? div(
              { class: "flex flex-col gap-2" },
              h(QuestionHeader, {
                askedAt: ask?.createdAt,
                image: revealed
                  ? undefined
                  : questionImageOrFavicon({
                      i18n,
                      image: question.image
                    }),
                onImageClick: setBigImage,
                question: question.question,
                time: question.time
              }),

              question && !revealed
                ? form(
                    {
                      action: `/api/host/${encodeURIComponent(data.host.pin)}/reveal`,
                      class: "flex justify-center",
                      method: "POST",
                      onSubmit: revealPost.onSubmit
                    },
                    button(
                      {
                        class: classNames(
                          "btn btn-warning",
                          revealPost.busy && "btn-disabled"
                        )
                      },
                      i18n.gettext("Skip question")
                    )
                  )
                : undefined,

              ol(
                { class: questionChoice },
                question.Choice.sort((a, b) => a.priority - b.priority).map(
                  (choice, index) =>
                    li(
                      { class: "contents", key: choice.id },
                      h(Pick, {
                        answer: choice.answer,
                        correct:
                          revealed && choice.correct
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
            )
          : undefined,

        question && revealed
          ? h(Score, { all: true, Play: data.host.Play })
          : undefined,

        !question ? h(Score, { all: true, Play: data.host.Play }) : undefined,

        h(BigImageDialog, { bigImage, setBigImage }),

        h(Footer, null)
      )
    : h(Loading, null);
}

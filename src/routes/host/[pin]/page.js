import classNames from "classnames";
import {
  a,
  b,
  button,
  div,
  form,
  h1,
  header,
  li,
  main,
  ol,
  p,
  section,
  span,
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
import { themeStyle } from "../../../lib/theme.js";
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
  const finished = !!(question && revealed && !data?.unasked.length);
  const joinUrl = data
    ? `${data.origin}/join/${encodeURIComponent(data.host.pin)}`
    : "";
  const total = data?.quiz.Question.length || 0;
  const askedCount = data ? total - data.unasked.length : 0;
  const isLobby = !!data && data.unasked.length == total;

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
            class: classNames(
              "btn btn-primary btn-lg",
              askPost.busy && "btn-disabled"
            )
          },
          data.unasked.length == total
            ? i18n.gettext("Start quiz")
            : i18n.gettext("Next question")
        )
      )
    : undefined;

  const askCard =
    data && question
      ? section(
          {
            class: classNames("paper", revealed ? "p-5 sm:p-6" : "p-5 sm:p-8")
          },
          div(
            { class: "q-panel" },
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

            ol(
              { class: questionChoice },
              question.Choice.slice()
                .sort((a, b) => a.priority - b.priority)
                .map((choice, index) =>
                  li(
                    { class: "contents", key: choice.id },
                    h(Pick, {
                      answer: choice.answer,
                      correct: revealed ? choice.correct : undefined,
                      dimmed: revealed && !choice.correct,
                      index,
                      onClick: () => {
                        alert(choice.correct ? "✅" : "❌");
                      }
                    })
                  )
                )
            ),

            !revealed
              ? form(
                  {
                    action: `/api/host/${encodeURIComponent(data.host.pin)}/reveal`,
                    class: "flex justify-center pt-1",
                    method: "POST",
                    onSubmit: revealPost.onSubmit
                  },
                  button(
                    {
                      class: classNames(
                        "btn btn-ghost btn-sm skip-btn",
                        revealPost.busy && "btn-disabled"
                      )
                    },
                    i18n.gettext("Skip question")
                  )
                )
              : undefined
          )
        )
      : undefined;

  return data
    ? div(
        { class: "host-root min-h-screen relative" },
        div({
          "aria-hidden": "true",
          class: "theme-backdrop",
          style: themeStyle({ theme: data.quiz.theme })
        }),
        div({ "aria-hidden": "true", class: "theme-scrim" }),
        div(
          { class: "shell shell-stage stage-host relative" },
          header(
            { class: "topbar" },
            a(
              { class: "brand", href: "/" },
              span({ "aria-hidden": "true", class: "brand-mark" }),
              "Lanquiz"
            ),
            !finished
              ? p({ class: "host-quiz-title" }, data.quiz.title)
              : undefined,
            question && !finished
              ? p(
                  { class: "stage-progress" },
                  `${String(askedCount).padStart(2, "0")} / ${String(total).padStart(2, "0")}`
                )
              : undefined
          ),

          main(
            { class: "flex-1 flex flex-col gap-5 sm:gap-6" },

            finished && question
              ? div(
                  { class: "finished-block" },
                  h1(
                    { class: "page-title text-center" },
                    i18n.gettext("Quiz finished")
                  ),
                  h(Score, { all: true, Play: data.host.Play }),
                  p(
                    { class: "stage-actions" },
                    a(
                      { class: "btn btn-quiet", href: "/" },
                      i18n.gettext("Quiz list")
                    )
                  )
                )
              : isLobby
                ? h(
                    Fragment,
                    null,
                    section(
                      { class: "paper lobby-card" },
                      div(
                        { class: "lobby-main" },
                        p({ class: "pin-label" }, i18n.gettext("Game PIN")),
                        p({ class: "pin-hero" }, b(null, data.host.pin)),
                        div(
                          { class: "lobby-actions" },
                          data.host.Play.length ? next : undefined,
                          !data.host.Play.length
                            ? p(
                                { class: "waiting-note" },
                                i18n.gettext("Waiting for players...")
                              )
                            : undefined
                        )
                      ),
                      div(
                        { class: "join-block" },
                        div({ class: "join-qr" }, h(QrCode, { text: joinUrl })),
                        p(
                          { class: "join-caption" },
                          i18n.gettext("Scan to join")
                        ),
                        a({ class: "join-url", href: joinUrl }, joinUrl)
                      )
                    ),
                    data.host.Play.length
                      ? h(Score, { all: true, Play: data.host.Play })
                      : undefined
                  )
                : question
                  ? revealed
                    ? div(
                        { class: "host-reveal" },
                        askCard,
                        div(
                          { class: "host-reveal-side" },
                          data.unasked.length
                            ? p({ class: "stage-actions" }, next)
                            : undefined,
                          h(Score, { all: true, Play: data.host.Play })
                        )
                      )
                    : askCard
                  : undefined
          ),

          h(BigImageDialog, { bigImage, setBigImage }),

          h(Footer, null)
        )
      )
    : h(Loading, null);
}

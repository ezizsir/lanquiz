import classNames from "classnames";
import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  header,
  input,
  label,
  li,
  main,
  ol,
  p,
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
import {
  questionChoice,
  QuestionHeader,
  questionImageOrFavicon
} from "../../../lib/question.js";
import { SavedToast } from "../../../lib/saved-toast.js";
import { Score } from "../../../lib/score.js";
import { themeStyle } from "../../../lib/theme.js";
import { PlayIdPickPost } from "../../api/play/[id]/pick/types.js";
import { PlayIdGet } from "../../api/play/[id]/types.js";
import { PlayIdUserPost } from "../../api/play/[id]/user/types.js";
import { ErrorPage } from "../../error.js";

export function PlayIdPage() {
  const { data, error } = useApi(PlayIdGet);
  const [saved, setSaved] = useState(0);
  const pickPost = useEnhance(PlayIdPickPost);
  const userPost = useEnhance(PlayIdUserPost, () =>
    setSaved((count) => count + 1)
  );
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

  const play = data?.host.Play.find(({ userId }) => userId == data?.user.id);
  const pickedAny = !!play?.Pick.some(({ choiceId }) =>
    question?.Choice.some(({ id }) => id == choiceId)
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [question?.id]);

  useTitle(
    finished ? i18n.gettext("Quiz finished") : data?.quiz.title || "..."
  );

  if (!data && error) {
    return h(
      ErrorPage,
      { error },
      p(
        { class: "page-sub" },
        i18n.gettext(
          "This game is no longer available. Ask the host for a new PIN."
        )
      )
    );
  }

  return data && play
    ? div(
        { class: "play-root min-h-screen relative" },
        div({
          "aria-hidden": "true",
          class: "theme-backdrop",
          style: themeStyle({ theme: data.quiz.theme })
        }),
        div({ "aria-hidden": "true", class: "theme-scrim" }),
        div(
          { class: "shell shell-narrow stage-play relative" },
          header(
            { class: "topbar" },
            a(
              { class: "brand", href: "/" },
              span({ "aria-hidden": "true", class: "brand-mark" }),
              "Lanquiz"
            )
          ),
          main(
            { class: "flex-1 flex flex-col gap-4 sm:gap-5" },

            finished
              ? h1({ class: "page-title" }, i18n.gettext("Quiz finished"))
              : undefined,

            data.unasked.length == data.quiz.Question.length
              ? form(
                  {
                    action: `/api/play/${encodeURIComponent(play.id)}/user`,
                    class: "paper player-form",
                    method: "POST",
                    onSubmit: userPost.onSubmit
                  },
                  div(
                    { class: "player-head" },
                    span(
                      { "aria-hidden": "true", class: "avatar-emoji" },
                      data.user.emoji
                    ),
                    fieldset(
                      { class: "fieldset" },
                      label(
                        { class: "fieldset-legend", for: "nick" },
                        i18n.gettext("Nick")
                      ),
                      input({
                        class: "input nick-input w-full",
                        defaultValue: data.user.nick || "",
                        id: "nick",
                        name: "nick"
                      })
                    )
                  ),
                  button(
                    {
                      class: classNames(
                        "btn btn-primary btn-lg btn-block",
                        userPost.busy && "btn-disabled"
                      )
                    },
                    i18n.gettext("Save")
                  )
                )
              : undefined,

            data.unasked.length != data.quiz.Question.length && finished
              ? form(
                  {
                    action: `/api/play/${encodeURIComponent(play.id)}/user`,
                    class: "paper player-form",
                    method: "POST",
                    onSubmit: userPost.onSubmit
                  },
                  div(
                    { class: "player-head" },
                    span(
                      { "aria-hidden": "true", class: "avatar-emoji" },
                      data.user.emoji
                    ),
                    p({ class: "player-nick" }, data.user.nick)
                  ),
                  fieldset(
                    { class: "fieldset" },
                    label(
                      { class: "fieldset-legend", for: "name" },
                      i18n.gettext("Real name")
                    ),
                    input({
                      class: "input w-full",
                      defaultValue: data.user.name || "",
                      id: "name",
                      name: "name"
                    }),
                    p(
                      { class: "helper mt-1" },
                      `(${i18n.gettext("If result is good")})`
                    )
                  ),
                  button(
                    {
                      class: classNames(
                        "btn btn-primary btn-lg btn-block",
                        userPost.busy && "btn-disabled"
                      )
                    },
                    i18n.gettext("Save")
                  )
                )
              : undefined,

            !question && data.unasked.length
              ? p(
                  { class: "waiting-card" },
                  i18n.gettext("Waiting for question...")
                )
              : undefined,

            question && !finished
              ? h(
                  Fragment,
                  null,
                  div(
                    { class: "paper p-5 sm:p-6" },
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
                        pickedAny,
                        question: question.question,
                        time: question.time
                      }),

                      ol(
                        { class: questionChoice },
                        question.Choice.slice()
                          .sort((a, b) => a.priority - b.priority)
                          .map((choice, index) => {
                            const pickedCurrent = !!play.Pick.some(
                              ({ choiceId }) => choiceId == choice.id
                            );
                            return li(
                              { class: "contents", key: choice.id },
                              form(
                                {
                                  action: `/api/play/${encodeURIComponent(play.id)}/pick`,
                                  class: "contents",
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
                                  correct:
                                    revealed &&
                                    (pickedCurrent || choice.correct)
                                      ? choice.correct
                                      : undefined,
                                  disabled:
                                    revealed || (pickedAny && !pickedCurrent),
                                  index,
                                  picked: pickedCurrent
                                })
                              )
                            );
                          })
                      )
                    )
                  ),
                  revealed
                    ? h(Score, { Play: data.host.Play, user: data.user })
                    : undefined
                )
              : undefined,

            question && finished
              ? h(Score, { Play: data.host.Play, user: data.user })
              : undefined
          ),

          saved
            ? h(SavedToast, {
                key: saved,
                message: i18n.gettext("Name saved")
              })
            : undefined,

          h(BigImageDialog, { bigImage, setBigImage }),

          h(Footer, null)
        )
      )
    : h(Loading, null);
}

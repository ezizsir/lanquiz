import classNames from "classnames";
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
import {
  questionChoice,
  QuestionHeader,
  questionImageOrFavicon
} from "../../../lib/question.js";
import { SavedToast } from "../../../lib/saved-toast.js";
import { Score } from "../../../lib/score.js";
import { defaultThemeGradient, themeStyle } from "../../../lib/theme.js";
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
  const finished = question && revealed && !data?.unasked.length;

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
    return h(ErrorPage, { error });
  }

  return data && play
    ? div(
        {
          class: classNames(
            "bg-center bg-cover min-h-screen shadow-sm p-4",
            defaultThemeGradient
          ),
          style: themeStyle({ theme: data.quiz.theme })
        },
        finished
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
          ? form(
              {
                action: `/api/play/${encodeURIComponent(play.id)}/user`,
                class: "bg-base-100 p-6 rounded-lg shadow-sm",
                method: "POST",
                onSubmit: userPost.onSubmit
              },
              p(null, data.user.emoji),
              fieldset(
                { class: "fieldset" },
                label(
                  { class: "fieldset-legend", for: "nick" },
                  i18n.gettext("Nick")
                ),
                input({
                  class: "input",
                  defaultValue: data.user.nick || "",
                  id: "nick",
                  name: "nick"
                })
              ),
              p(
                null,
                button(
                  {
                    class: classNames(
                      "btn btn-primary mt-4",
                      userPost.busy && "btn-disabled"
                    )
                  },
                  i18n.gettext("Save")
                )
              )
            )
          : undefined,

        data.unasked.length != data.quiz.Question.length && finished
          ? form(
              {
                action: `/api/play/${encodeURIComponent(play.id)}/user`,
                class: "bg-base-100 mt-4 p-6 rounded-lg shadow-sm",
                method: "POST",
                onSubmit: userPost.onSubmit
              },
              p(null, data.user.emoji),
              div(
                null,
                p(null, data.user.nick),
                fieldset(
                  { class: "fieldset" },
                  label(
                    { class: "fieldset-legend", for: "name" },
                    i18n.gettext("Real name")
                  ),
                  " ",
                  input({
                    class: "input",
                    defaultValue: data.user.name || "",
                    id: "name",
                    name: "name"
                  }),
                  ` (${i18n.gettext("If result is good")})`
                ),
                p(
                  null,
                  button(
                    {
                      class: classNames(
                        "btn btn-primary mt-4",
                        userPost.busy && "btn-disabled"
                      )
                    },
                    i18n.gettext("Save")
                  )
                )
              )
            )
          : undefined,

        !question && data.unasked.length
          ? p({ class: "mt-4" }, i18n.gettext("Waiting for question..."))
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
                pickedAny,
                question: question.question,
                time: question.time
              }),

              ol(
                { class: questionChoice },
                question.Choice.sort((a, b) => a.priority - b.priority).map(
                  (choice, index) => {
                    const pickedCurrent = !!play?.Pick.some(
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
                            revealed && (pickedCurrent || choice.correct)
                              ? choice.correct
                              : undefined,
                          disabled: revealed || (pickedAny && !pickedCurrent),
                          index,
                          picked: pickedCurrent
                        })
                      )
                    );
                  }
                )
              )
            )
          : undefined,

        question && revealed
          ? h(Score, { Play: data.host.Play, user: data.user })
          : undefined,

        saved
          ? h(SavedToast, {
              key: saved,
              message: i18n.gettext("Name saved")
            })
          : undefined,

        h(BigImageDialog, { bigImage, setBigImage }),

        h(Footer, null)
      )
    : h(Loading, null);
}

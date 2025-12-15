import "./+page.css";
import { h } from "preact";
import Helmet from "preact-helmet";
import { useEffect } from "preact/hooks";

import {
  a,
  b,
  button,
  div,
  form,
  h1,
  h3,
  img,
  li,
  ol,
  p
} from "../../../lib/html.js";
import { getLang } from "../../../lib/lang.js";
import { useApiRouteWithSamePath } from "../../../lib/use-api-route-with-same-path.js";
import { apiHostPinGetOutput } from "../../api/host/[pin]/$types.js";

export function HostPinPage() {
  const { data, params, refresh } = useApiRouteWithSamePath({
    schema: apiHostPinGetOutput
  });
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

  return data
    ? div(
        null,
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title:
            data.unasked.length || data.host.unanswered.length
              ? data.quiz.title
              : t("Quiz finished")
        }),

        !data.unasked.length && !data.host.unanswered.length
          ? div(
              null,
              p(
                null,
                a(
                  { href: `/${encodeURIComponent(params.lang)}` },
                  t("Quiz list")
                )
              ),
              h1(null, t("Quiz finished"))
            )
          : undefined,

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

        data.host.unanswered.length
          ? data.host.unanswered.slice(0, 1).map((question) =>
              div(
                { key: question.id },
                h1(null, question.question),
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
                    (choice) => li({ key: choice.id }, h3(null, choice.answer))
                  )
                )
              )
            )
          : div(
              null,
              data.unasked.length
                ? div(
                    null,
                    data.unasked.length == data.quiz.Question.length
                      ? p(
                          { class: "pin" },
                          t("Game PIN: {pin}", { pin: data.host.pin })
                        )
                      : undefined,
                    form(
                      {
                        action: `/${encodeURIComponent(params.lang)}/api/host/${encodeURIComponent(params.pin)}/ask`,
                        method: "POST"
                      },
                      button(
                        null,
                        data.unasked.length == data.quiz.Question.length
                          ? t("Start quiz")
                          : t("Next question")
                      )
                    )
                  )
                : undefined,
              ol(
                null,
                data.host.Play.map((play) =>
                  li(
                    { key: play.id },
                    play.user.emoji,
                    " ",
                    play.user.nick,
                    " ",
                    b(null, play.user.name),
                    play.score ? `: ${play.score}` : undefined
                  )
                )
              )
            )
      )
    : div(null, "...");
}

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
  i,
  img,
  input,
  label,
  li,
  ol,
  p
} from "../../../lib/html.js";
import { getLang } from "../../../lib/lang.js";
import { useApiRouteWithSamePath } from "../../../lib/use-api-route-with-same-path.js";
import { apiPlayIdGetOutput } from "../../api/play/[id]/$types.js";

export function PlayIdPage() {
  const { data, params, refresh } = useApiRouteWithSamePath({
    schema: apiPlayIdGetOutput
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

        form(
          {
            action: `/${encodeURIComponent(params.lang)}/api/play/${encodeURIComponent(params.id)}/user`,
            method: "POST"
          },
          p(null, data.user.emoji),
          data.unasked.length
            ? p(
                null,
                label({ for: "nick" }, `${t("Nick")}`),
                " ",
                input({ id: "nick", name: "nick", value: data.user.nick }),
                " ",
                button(null, t("Save"))
              )
            : div(
                null,
                p(null, data.user.nick),
                !data.host.unanswered.length
                  ? p(
                      null,
                      label({ for: "name" }, t("Real name")),
                      " ",
                      input({
                        id: "name",
                        name: "name",
                        value: data.user.name
                      }),
                      ` (${t("If result is good")})`
                    )
                  : undefined,
                p(null, button(null, t("Save")))
              )
        ),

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
                    (choice) =>
                      li(
                        { key: choice.id },
                        data.host.Play.find(
                          ({ userId }) => userId == data.user.id
                        )?.Pick.some(({ choiceId }) =>
                          question.Choice.some(({ id }) => id == choiceId)
                        )
                          ? h3(
                              null,
                              choice.answer,
                              choice.correct ? "✅" : undefined
                            )
                          : form(
                              {
                                action: `/${encodeURIComponent(params.lang)}/api/play/${params.id}/pick`,
                                method: "POST"
                              },
                              input({
                                name: "choiceId",
                                type: "hidden",
                                value: choice.id
                              }),
                              button(null, h3(null, choice.answer))
                            )
                      )
                  )
                )
              )
            )
          : ol(
              null,
              data.host.Play.map((play) =>
                li(
                  { key: play.id },
                  play.user.emoji,
                  " ",
                  play.user.nick == data.user.nick
                    ? b(null, play.user.nick)
                    : play.user.nick,
                  " ",
                  i(null, play.user.name),
                  play.score ? `: ${play.score}` : undefined
                )
              )
            )
      )
    : div(null, "...");
}

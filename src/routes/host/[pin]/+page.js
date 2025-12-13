import "./+page.css";
import { h } from "preact";
import Helmet from "preact-helmet";
import { useRoute } from "preact-iso";
import { useEffect, useState } from "preact/hooks";
import { up } from "up-fetch";

import { getLang } from "../../../lib/lang.js";
import { apiHostPinGetOutput } from "../../api/host/[pin]/$types.js";

export function HostPinPage() {
  const { params } = useRoute();
  const t = getLang(params.lang);
  const [data, setData] = useState(
    /** @type {import("zod").infer<typeof apiHostPinGetOutput> | undefined} */ (
      undefined
    ),
  );
  const [refreshedAt, triggerRefresh] = useState(Date.now());
  useEffect(() => {
    const self = up(fetch);
    (async () => {
      setData(
        await self(
          `/${encodeURIComponent(params.lang)}/api/host/${params.pin}`,
          { schema: apiHostPinGetOutput },
        ),
      );
    })();
    return () => {};
  }, [refreshedAt]);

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
            triggerRefresh(Date.now());
          }
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return data
    ? h(
        "div",
        null,
        h(Helmet, {
          htmlAttributes: { lang: params.lang },
          title:
            data.unasked.length || data.host.unanswered.length
              ? data.quiz.title
              : t("Quiz finished"),
        }),

        !data.unasked.length && !data.host.unanswered.length
          ? h(
              "div",
              null,
              h(
                "p",
                null,
                h(
                  "a",
                  { href: `/${encodeURIComponent(params.lang)}` },
                  t("Quiz list"),
                ),
              ),
              h("h1", null, t("Quiz finished")),
            )
          : undefined,

        (() => {
          const theme = data.quiz.theme;
          return theme
            ? data.Content.filter(({ imageId }) => imageId == theme.id).map(
                (content) =>
                  h(
                    "p",
                    { key: content.imageId },
                    h("img", {
                      alt: theme.alt,
                      height: theme.height || 200,
                      src: `data:image/png;base64,${content.base64}`,
                      title: theme.alt,
                      width: theme.width || 300,
                    }),
                  ),
              )
            : undefined;
        })(),

        data.host.unanswered.length
          ? data.host.unanswered.slice(0, 1).map((question) =>
              h(
                "div",
                { key: question.id },
                h("h1", null, question.question),
                h(
                  "p",
                  null,
                  t("{value} s", { value: Math.floor(question.time / 1000) }),
                ),
                (() => {
                  const image = question.Image;
                  return image
                    ? data.Content.filter(
                        ({ imageId }) => imageId == image.id,
                      ).map((content) =>
                        h(
                          "p",
                          { key: content.imageId },
                          h("img", {
                            alt: image.alt,
                            height: image.height,
                            src: `data:image/png;base64,${content.base64}`,
                            title: image.alt,
                            width: image.width,
                          }),
                        ),
                      )
                    : undefined;
                })(),
                h(
                  "ol",
                  { class: "choices" },
                  question.Choice.sort((a, b) => a.priority - b.priority).map(
                    (choice) =>
                      h("li", { key: choice.id }, h("h3", null, choice.answer)),
                  ),
                ),
              ),
            )
          : h(
              "div",
              null,
              data.unasked.length
                ? h(
                    "div",
                    null,
                    data.unasked.length == data.quiz.Question.length
                      ? h(
                          "p",
                          { class: "pin" },
                          t("Game PIN: {pin}", { pin: data.host.pin }),
                        )
                      : undefined,
                    h(
                      "form",
                      {
                        action: `/${encodeURIComponent(params.lang)}/api/host/${encodeURIComponent(params.pin)}/ask`,
                        method: "POST",
                      },
                      h(
                        "button",
                        null,
                        data.unasked.length == data.quiz.Question.length
                          ? t("Start quiz")
                          : t("Next question"),
                      ),
                    ),
                  )
                : undefined,
              h(
                "ol",
                null,
                data.host.Play.map((play) =>
                  h(
                    "li",
                    { key: play.id },
                    play.user.emoji,
                    " ",
                    play.user.nick,
                    " ",
                    h("b", null, play.user.name),
                    play.score ? `: ${play.score}` : undefined,
                  ),
                ),
              ),
            ),
      )
    : h("div", null, "...");
}

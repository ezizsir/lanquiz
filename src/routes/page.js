import classNames from "classnames";
import {
  a,
  button,
  div,
  figure,
  form,
  h2,
  img,
  input,
  label,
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
import { useMeta, useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";

import { Footer } from "../lib/footer.js";
import { Loading } from "../lib/loading.js";
import { questionImageOrFavicon } from "../lib/question.js";
import { themeStyle } from "../lib/theme.js";
import { PlayPost } from "./api/play/types.js";
import { HomeGet } from "./api/types.js";

export function HomePage() {
  const { data } = useApi(HomeGet);
  const playPost = useEnhance(PlayPost);
  const i18n = useI18n();
  useTitle(
    "Lanquiz — Free classroom quiz game over local Wi-Fi | Kahoot alternative"
  );
  useMeta({
    content:
      "Run a classroom quiz game on your laptop over the school Wi-Fi. Free self-hosted Kahoot alternative for teachers: students join by PIN or QR, offline-friendly, no accounts.",
    name: "description"
  });
  useMeta({
    content:
      "classroom quiz game, Kahoot alternative, offline quiz game for teachers, quiz over local Wi-Fi, no-internet classroom quiz, LAN quiz, self-hosted quiz",
    name: "keywords"
  });

  return data
    ? div(
        { class: "shell" },
        main(
          { class: "flex-1" },
          h("h1", { class: "home-title" }, "Lanquiz"),
          div(
            { class: "home-grid" },
            section(
              { class: "paper join-panel" },
              form(
                {
                  action: "/api/play",
                  class: "form-stack",
                  method: "POST",
                  onSubmit: playPost.onSubmit
                },
                input({
                  id: "playId",
                  name: "playId",
                  type: "hidden",
                  value: data.play?.id || ""
                }),
                p(
                  { class: "fieldset m-0" },
                  label(
                    { class: "fieldset-legend", for: "hostPin" },
                    i18n.gettext("Game PIN")
                  ),
                  input({
                    class: "input pin-input",
                    id: "hostPin",
                    name: "hostPin",
                    type: "number"
                  })
                ),
                button(
                  {
                    class: classNames(
                      "btn btn-primary btn-lg btn-block",
                      playPost.busy && "btn-disabled"
                    )
                  },
                  i18n.gettext("Play quiz")
                )
              ),
              p({ class: "or-rule" }, i18n.gettext("or")),
              div(
                { class: "home-links" },
                a(
                  { class: "text-link", href: "/import" },
                  i18n.gettext("Import quiz")
                ),
                data.play
                  ? p(
                      null,
                      span(
                        { class: "muted" },
                        i18n.gettext("Continue play") + ": "
                      ),
                      a(
                        {
                          class: "text-link",
                          href: `/play/${encodeURIComponent(data.play.id)}`
                        },
                        data.play.title
                      )
                    )
                  : undefined
              )
            ),
            a(
              { class: "create-tile", href: "/create" },
              span({ "aria-hidden": "true", class: "create-plus" }, "+"),
              span({ class: "create-tile-title" }, i18n.gettext("Create quiz"))
            )
          ),

          data.Quiz.length
            ? h(
                Fragment,
                null,
                div(
                  { class: "section-head" },
                  h2({ class: "section-title" }, i18n.gettext("Quiz list")),
                  span(
                    { class: "muted font-mono tabular-nums text-xs" },
                    String(data.Quiz.length).padStart(2, "0")
                  )
                ),
                ol(
                  { class: "quiz-grid" },
                  data.Quiz.slice()
                    .sort((a, b) => b.createdAt - a.createdAt)
                    .map((quiz) => {
                      const image = questionImageOrFavicon({
                        i18n,
                        image: quiz.cover
                      });
                      return li(
                        { class: "paper quiz-card", key: quiz.id },
                        figure(
                          {
                            class: "quiz-cover",
                            style: themeStyle({ theme: quiz.theme })
                          },
                          img({
                            alt: image.alt,
                            class: "object-contain",
                            height: image.height,
                            src: image.src,
                            title: image.alt,
                            width: image.width
                          })
                        ),
                        div(
                          { class: "quiz-body" },
                          h2(
                            { class: "quiz-title" },
                            a(
                              {
                                href: `/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`
                              },
                              quiz.title
                            )
                          ),
                          p({ class: "quiz-creator" }, quiz.creatorUsername)
                        )
                      );
                    })
                )
              )
            : undefined
        ),

        h(Footer, null)
      )
    : h(Loading, null);
}

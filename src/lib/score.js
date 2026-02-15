import classNames from "classnames";

import { div, i, li, ol, span } from "./evikit/html.js";
import { useI18n } from "./evikit/i18n.js";

/** @param {{ all?: boolean, Play: { id: string, score: { streak: number, sum: number }, user: { emoji?: string | undefined, name?: string | undefined, nick?: string | undefined } }[], user?: { nick?: string | undefined } | undefined }} props */
export function Score({ all, Play, user }) {
  const i18n = useI18n();
  return ol(
    { class: "bg-base-100 list mt-6 rounded-box shadow-md" },
    Play.map(
      (play, index) =>
        (all || index < 3 || play.user.nick == user?.nick) &&
        li(
          { class: "list-row", key: play.id },
          div(
            { class: "font-thin tabular-nums text-3xl" },
            all || index < 3 ? `#${index + 1}` : "👍",
            play.score.sum
              ? span(
                  { class: "opacity-30" },
                  `${all || index < 3 ? ":" : ""} ${play.score.sum}`
                )
              : undefined
          ),
          div(
            {
              class: !play.user.nick && !play.user.name ? "text-4xl" : ""
            },
            play.user.emoji,
            div(
              { class: "opacity-60 text-xs uppercase" },
              span(
                {
                  class: play.user.nick == user?.nick ? "font-bold" : undefined
                },
                play.user.nick
              ),
              " ",
              i(null, play.user.name)
            )
          ),
          play.score.streak > 1
            ? span(
                {
                  class: classNames(
                    "badge",
                    play.score.streak == 2 && "badge-info",
                    play.score.streak == 3 && "badge-warning",
                    play.score.streak >= 4 && "badge-error",
                    "mt-2"
                  )
                },
                i18n.ngettext(
                  "%1 in a row",
                  "%1 in a row",
                  play.score.streak,
                  play.score.streak
                )
              )
            : undefined
        )
    )
  );
}

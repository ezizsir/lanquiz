import classNames from "classnames";
import { i, li, ol, span, useI18n } from "evikit";

/** @param {{ all?: boolean, Play: { id: string, score: { streak: number, sum: number }, user: { emoji?: string | undefined, name?: string | undefined, nick?: string | undefined } }[], user?: { nick?: string | undefined } | undefined }} props */
export function Score({ all, Play, user }) {
  const i18n = useI18n();
  return !Play.length
    ? undefined
    : ol(
        {
          class: classNames("score-list paper", all && "score-list-all")
        },
        Play.map(
          (play, index) =>
            (all || index < 3 || play.user.nick == user?.nick) &&
            li(
              {
                class: classNames(
                  "score-row",
                  play.user.nick == user?.nick && "is-self"
                ),
                key: play.id
              },
              span(
                { class: "score-rank" },
                all || index < 3 ? `#${index + 1}` : "👍"
              ),
              span({ class: "score-emoji" }, play.user.emoji),
              span(
                { class: "score-name" },
                span({ class: "score-nick" }, play.user.nick),
                " ",
                play.user.name
                  ? i({ class: "score-real" }, play.user.name)
                  : undefined
              ),
              play.score.streak > 1
                ? span(
                    {
                      class: classNames(
                        "badge score-streak",
                        play.score.streak == 2 && "badge-info",
                        play.score.streak == 3 && "badge-warning",
                        play.score.streak >= 4 && "badge-error"
                      )
                    },
                    i18n.ngettext(
                      "%1 in a row",
                      "%1 in a row",
                      play.score.streak,
                      play.score.streak
                    )
                  )
                : undefined,
              span({ class: "score-sum" }, play.score.sum || 0)
            )
        )
      );
}

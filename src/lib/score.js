import { div, i, li, ol, span } from "./html.js";

/** @param {{ Play: { id: string, score: number, user: { emoji: string | null, name: string | null, nick: string | null } }[], user?: { nick: string | null } | null }} props */
export function Score({ Play, user }) {
  return ol(
    { class: "bg-base-100 list mt-6 rounded-box shadow-md" },
    Play.map(
      (play, index) =>
        index < 3 ||
        (play.user.nick == user?.nick &&
          li(
            { class: "list-row", key: play.id },
            div(
              { class: "font-thin tabular-nums text-3xl" },
              `#${index + 1}`,
              play.score
                ? span({ class: "opacity-30" }, `: ${play.score}`)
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
                    class:
                      play.user.nick == user?.nick ? "font-bold" : undefined
                  },
                  play.user.nick
                ),
                " ",
                i(null, play.user.name)
              )
            )
          ))
    )
  );
}

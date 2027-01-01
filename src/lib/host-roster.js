import classNames from "classnames";
import {
  button,
  details,
  form,
  input,
  li,
  ol,
  span,
  summary,
  useEnhance,
  useI18n
} from "evikit";
import { useState } from "preact/hooks";

import { HostPinKickPost } from "../routes/api/host/[pin]/kick/types.js";

/**
 * @typedef {{ id: string, user: { emoji?: string | undefined, name?: string | undefined, nick?: string | undefined } }} RosterPlay
 */

/** @param {{ pin: number | string, Play: RosterPlay[] }} props */
export function HostRoster({ pin, Play }) {
  const i18n = useI18n();
  const kickPost = useEnhance(HostPinKickPost);
  const [open, setOpen] = useState(false);
  return Play.length
    ? details(
        { class: "host-roster paper", open },
        summary(
          {
            class: "roster-summary",
            onClick: (/** @type {MouseEvent} */ event) => {
              event.preventDefault();
              setOpen((value) => !value);
            }
          },
          span({ class: "roster-title" }, i18n.gettext("Players")),
          span({ class: "roster-count" }, String(Play.length))
        ),
        open
          ? ol(
              { class: "roster-list" },
              Play.map((play) =>
                li(
                  { class: "roster-row", key: play.id },
                  span(
                    { class: "roster-name" },
                    span(
                      { class: "roster-nick" },
                      `${play.user.emoji || "🙂"} ${play.user.nick || play.user.name || ""}`
                    ),
                    play.user.name && play.user.nick
                      ? span({ class: "roster-real" }, ` ${play.user.name}`)
                      : undefined
                  ),
                  form(
                    {
                      action: `/api/host/${encodeURIComponent(pin)}/kick`,
                      class: "roster-kick",
                      method: "POST",
                      onSubmit: kickPost.onSubmit
                    },
                    input({ name: "playId", type: "hidden", value: play.id }),
                    button(
                      {
                        class: classNames(
                          "btn btn-danger btn-xs roster-kick-btn",
                          kickPost.busy && "btn-disabled"
                        ),
                        type: "submit"
                      },
                      i18n.gettext("Kick")
                    )
                  )
                )
              )
            )
          : undefined
      )
    : undefined;
}

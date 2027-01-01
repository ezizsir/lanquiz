import classNames from "classnames";
import { div, h2, li, ol, p, section, span, useI18n } from "evikit";
import { useMemo } from "preact/hooks";

/**
 * @typedef {{ choiceId?: string | undefined, playId: string, status: "correct" | "wrong" | "none" }} ReviewPlayer
 * @typedef {{ choiceId: string, correct: boolean, count: number }} ReviewChoice
 * @typedef {{ choices: ReviewChoice[], players: ReviewPlayer[], questionId: string }} Review
 * @typedef {{ Choice: { answer: string, correct: number, id: string, priority: number }[], id: string }} ReviewQuestion
 * @typedef {{ id: string, user: { emoji?: string | undefined, name?: string | undefined, nick?: string | undefined } }} ReviewPlay
 */

/**
 * @param {{ Play: ReviewPlay[], Question: ReviewQuestion, review: Review }} props
 */
export function HostReview({ Play, Question, review }) {
  const i18n = useI18n();

  const model = useMemo(() => {
    const rowsByPlayId = new Map(
      review.players.map((row) => [row.playId, row])
    );
    const countsByChoiceId = new Map(
      review.choices.map((row) => [row.choiceId, row.count])
    );
    const answerByChoiceId = new Map(
      Question.Choice.map((choice) => [choice.id, choice.answer])
    );
    const choices = Question.Choice.slice()
      .sort((a, b) => a.priority - b.priority)
      .map((choice) => ({
        ...choice,
        count: countsByChoiceId.get(choice.id) || 0
      }));
    let correct = 0;
    let wrong = 0;
    let none = 0;
    for (const row of review.players) {
      if (row.status == "correct") {
        correct += 1;
      } else if (row.status == "wrong") {
        wrong += 1;
      } else {
        none += 1;
      }
    }
    return { answerByChoiceId, choices, correct, none, rowsByPlayId, wrong };
  }, [Question, review]);

  const badge = (/** @type {"correct" | "wrong" | "none"} */ status) =>
    span(
      {
        class: classNames(
          "review-badge",
          status == "correct" && "review-badge-correct",
          status == "wrong" && "review-badge-wrong",
          status == "none" && "review-badge-none"
        )
      },
      status == "correct"
        ? i18n.gettext("Correct")
        : status == "wrong"
          ? i18n.gettext("Wrong")
          : i18n.gettext("No answer")
    );

  return section(
    { class: "host-review" },
    div(
      { class: "review-head" },
      h2({ class: "review-title" }, i18n.gettext("Answer breakdown")),
      div(
        { class: "review-summary" },
        span(
          { class: "review-chip review-chip-correct" },
          span({ class: "review-chip-label" }, i18n.gettext("Correct")),
          " ",
          span({ class: "review-chip-value" }, String(model.correct))
        ),
        span(
          { class: "review-chip review-chip-wrong" },
          span({ class: "review-chip-label" }, i18n.gettext("Wrong")),
          " ",
          span({ class: "review-chip-value" }, String(model.wrong))
        ),
        span(
          { class: "review-chip review-chip-none" },
          span({ class: "review-chip-label" }, i18n.gettext("No answer")),
          " ",
          span({ class: "review-chip-value" }, String(model.none))
        )
      )
    ),
    div(
      { class: "review-grid" },
      div(
        { class: "review-col" },
        p({ class: "review-subtitle" }, i18n.gettext("Players")),
        ol(
          { class: "review-player-list" },
          Play.map((play) => {
            const row = model.rowsByPlayId.get(play.id);
            const status = row?.status || "none";
            const pickedAnswer =
              status == "wrong" && row?.choiceId
                ? model.answerByChoiceId.get(row.choiceId)
                : undefined;
            return li(
              { class: "review-player", key: play.id },
              div(
                { class: "review-who" },
                span(
                  { class: "review-nick" },
                  `${play.user.emoji || "🙂"} ${play.user.nick || play.user.name || ""}`
                ),
                pickedAnswer
                  ? span(
                      { class: "review-picked" },
                      span(
                        { class: "review-picked-label" },
                        `${i18n.gettext("Picked")}:`
                      ),
                      " ",
                      span({
                        class: "review-picked-answer",
                        dangerouslySetInnerHTML: { __html: pickedAnswer }
                      })
                    )
                  : undefined
              ),
              badge(status)
            );
          })
        )
      ),
      div(
        { class: "review-col" },
        p({ class: "review-subtitle" }, i18n.gettext("Answers")),
        ol(
          { class: "review-dist-list" },
          model.choices.map((choice) =>
            li(
              {
                class: classNames(
                  "review-dist-row",
                  choice.correct == 1 && "is-correct",
                  choice.correct != 1 && choice.count > 0 && "is-wrong"
                ),
                key: choice.id
              },
              span(
                { "aria-hidden": "true", class: "review-dist-mark" },
                choice.correct == 1 ? "✓" : "✗"
              ),
              span({
                class: "review-dist-answer",
                dangerouslySetInnerHTML: { __html: choice.answer }
              }),
              choice.correct == 1
                ? span(
                    { class: "review-dist-correct" },
                    i18n.gettext("Correct")
                  )
                : undefined,
              span(
                {
                  "aria-label": `${i18n.gettext("Answers")}: ${choice.count}`,
                  class: classNames(
                    "review-dist-count",
                    !choice.count && "is-zero"
                  )
                },
                String(choice.count)
              )
            )
          )
        )
      )
    )
  );
}

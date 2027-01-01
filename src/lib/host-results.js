import classNames from "classnames";
import {
  button,
  div,
  h2,
  h3,
  li,
  ol,
  p,
  section,
  span,
  table,
  tbody,
  td,
  th,
  thead,
  tr,
  useI18n
} from "evikit";
import { useMemo, useState } from "preact/hooks";

/**
 * @typedef {{ choiceId?: string | undefined, questionId: string, status: "correct" | "wrong" | "none" }} AnswerStatus
 * @typedef {{ accuracy: number, answered: number, answers: AnswerStatus[], correct: number, noAnswer: number, playId: string, rank: number, score: { streak: number, sum: number }, userId: string, wrong: number }} StatsPlayer
 * @typedef {{ answer: string, choiceId: string, correct: boolean, count: number }} StatsChoice
 * @typedef {{ accuracy: number, answered: number, asked: boolean, choices: StatsChoice[], correct: number, index: number, noAnswer: number, question: string, questionId: string, time: number, wrong: number }} StatsQuestion
 * @typedef {{ askedQuestions: number, averageAccuracy: number, averageScore: number, correctPicks: number, players: StatsPlayer[], questions: StatsQuestion[], totalPicks: number, totalPlayers: number, totalQuestions: number }} Stats
 * @typedef {{ id: string, user: { emoji?: string | undefined, name?: string | undefined, nick?: string | undefined } }} ResultsPlay
 */

/**
 * @param {{ Play: ResultsPlay[], stats: Stats }} props
 */
export function HostResults({ Play, stats }) {
  const i18n = useI18n();
  const [selectedPlayId, setSelectedPlayId] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  const [selectedQuestionId, setSelectedQuestionId] = useState(
    /** @type {string | undefined} */ (undefined)
  );

  const model = useMemo(() => {
    const infoByPlayId = new Map(Play.map((play) => [play.id, play.user]));
    const playerByPlayId = new Map(
      stats.players.map((player) => [player.playId, player])
    );
    const answersByPlayId = new Map(
      stats.players.map((player) => [
        player.playId,
        new Map(player.answers.map((answer) => [answer.questionId, answer]))
      ])
    );
    const choiceAnswerByQuestionId = new Map(
      stats.questions.map((question) => [
        question.questionId,
        new Map(
          question.choices.map((choice) => [choice.choiceId, choice.answer])
        )
      ])
    );
    return {
      answersByPlayId,
      choiceAnswerByQuestionId,
      infoByPlayId,
      playerByPlayId
    };
  }, [Play, stats]);

  const statusText = (/** @type {"correct" | "wrong" | "none"} */ status) =>
    status == "correct"
      ? i18n.gettext("Correct")
      : status == "wrong"
        ? i18n.gettext("Wrong")
        : i18n.gettext("No answer");

  const statusBadge = (
    /** @type {"correct" | "wrong" | "none"} */ status,
    /** @type {string} */ key
  ) =>
    span(
      {
        class: classNames(
          "review-badge",
          status == "correct" && "review-badge-correct",
          status == "wrong" && "review-badge-wrong",
          status == "none" && "review-badge-none"
        ),
        key
      },
      statusText(status)
    );

  const statCard = (
    /** @type {string} */ label,
    /** @type {string | number} */ value,
    /** @type {string} */ tone
  ) =>
    div(
      { class: classNames("result-stat", tone) },
      span({ class: "result-stat-value" }, String(value)),
      span({ class: "result-stat-label" }, label)
    );

  const selectedPlayer =
    selectedPlayId != undefined
      ? model.playerByPlayId.get(selectedPlayId)
      : undefined;
  const selectedPlayerInfo =
    selectedPlayId != undefined
      ? model.infoByPlayId.get(selectedPlayId)
      : undefined;

  const playerAnswers = selectedPlayer
    ? stats.questions.map((question) => {
        const answer = model.answersByPlayId
          .get(selectedPlayer.playId)
          ?.get(question.questionId);
        const status = answer?.status || "none";
        const picked =
          status == "wrong" && answer?.choiceId
            ? model.choiceAnswerByQuestionId
                .get(question.questionId)
                ?.get(answer.choiceId)
            : undefined;
        return { answer, picked, question, status };
      })
    : [];

  const selectedQuestion =
    selectedQuestionId != undefined
      ? stats.questions.find(
          ({ questionId }) => questionId == selectedQuestionId
        )
      : undefined;

  const selectedQuestionPlayers = selectedQuestion
    ? stats.players.map((player) => {
        const answer = model.answersByPlayId
          .get(player.playId)
          ?.get(selectedQuestion.questionId);
        const status = answer?.status || "none";
        const picked =
          status == "wrong" && answer?.choiceId
            ? model.choiceAnswerByQuestionId
                .get(selectedQuestion.questionId)
                ?.get(answer.choiceId)
            : undefined;
        return {
          picked,
          player,
          status,
          user: model.infoByPlayId.get(player.playId)
        };
      })
    : [];

  return div(
    { class: "results-dashboard" },

    div(
      { class: "results-stats" },
      statCard(i18n.gettext("Players"), stats.totalPlayers, "is-primary"),
      statCard(i18n.gettext("Questions"), stats.totalQuestions, "is-secondary"),
      statCard(i18n.gettext("Answers"), stats.totalPicks, "is-info"),
      statCard(
        i18n.gettext("Correct answers"),
        stats.correctPicks,
        "is-success"
      ),
      statCard(
        i18n.gettext("Average accuracy"),
        `${Math.round(stats.averageAccuracy * 100)}%`,
        "is-accent"
      ),
      statCard(
        i18n.gettext("Average score"),
        Math.round(stats.averageScore),
        "is-warning"
      )
    ),

    section(
      { class: "paper results-section" },
      h2({ class: "results-title" }, i18n.gettext("Players")),
      div(
        { class: "results-table-wrap" },
        table(
          { class: "results-table" },
          thead(
            { class: "results-thead" },
            tr(
              null,
              th({ scope: "col" }, "#"),
              th({ scope: "col" }, i18n.gettext("Player")),
              th({ scope: "col" }, i18n.gettext("Score")),
              th({ scope: "col" }, i18n.gettext("Correct")),
              th({ scope: "col" }, i18n.gettext("Wrong")),
              th({ scope: "col" }, i18n.gettext("No answer")),
              th({ scope: "col" }, i18n.gettext("Accuracy"))
            )
          ),
          tbody(
            null,
            stats.players.map((player) => {
              const info = model.infoByPlayId.get(player.playId);
              const selected = selectedPlayId == player.playId;
              return tr(
                {
                  class: classNames(
                    "results-player-row",
                    selected && "is-selected"
                  ),
                  key: player.playId
                },
                td(
                  null,
                  button(
                    {
                      "aria-pressed": selected,
                      class: "results-pick-btn",
                      onClick: () =>
                        setSelectedPlayId(selected ? undefined : player.playId),
                      type: "button"
                    },
                    span({ class: "results-rank" }, `#${player.rank}`),
                    span(
                      { class: "results-nick" },
                      `${info?.emoji || "🙂"} ${info?.nick || info?.name || ""}`
                    ),
                    info?.name && info?.nick
                      ? span({ class: "results-real" }, info.name)
                      : undefined
                  )
                ),
                td({ class: "results-num" }, String(player.score.sum)),
                td({ class: "results-num is-correct" }, String(player.correct)),
                td({ class: "results-num is-wrong" }, String(player.wrong)),
                td({ class: "results-num is-none" }, String(player.noAnswer)),
                td(
                  { class: "results-num" },
                  `${Math.round(player.accuracy * 100)}%`
                )
              );
            })
          )
        )
      ),

      selectedPlayer
        ? div(
            { class: "results-detail" },
            h3(
              { class: "results-detail-title" },
              `${i18n.gettext("Player")}: ${selectedPlayerInfo?.nick || selectedPlayerInfo?.name || ""}`
            ),
            ol(
              { class: "results-detail-list" },
              playerAnswers.map(({ picked, question, status }) =>
                li(
                  { class: "results-detail-row", key: question.questionId },
                  span(
                    { class: "results-q-index" },
                    String(question.index + 1).padStart(2, "0")
                  ),
                  span({
                    class: "results-q-text",
                    dangerouslySetInnerHTML: { __html: question.question }
                  }),
                  statusBadge(status, `status-${question.questionId}`),
                  picked
                    ? span(
                        { class: "results-picked" },
                        `${i18n.gettext("Picked")}: `,
                        span({
                          dangerouslySetInnerHTML: { __html: picked }
                        })
                      )
                    : undefined
                )
              )
            )
          )
        : undefined
    ),

    section(
      { class: "paper results-section" },
      h2({ class: "results-title" }, i18n.gettext("Questions")),
      ol(
        { class: "results-q-list" },
        stats.questions.map((question) => {
          const selected = selectedQuestionId == question.questionId;
          return li(
            { class: "results-q-item", key: question.questionId },
            button(
              {
                "aria-pressed": selected,
                class: classNames(
                  "results-q-btn",
                  selected && "is-selected",
                  !question.asked && "is-unasked"
                ),
                onClick: () =>
                  setSelectedQuestionId(
                    selected ? undefined : question.questionId
                  ),
                type: "button"
              },
              span(
                { class: "results-q-index" },
                String(question.index + 1).padStart(2, "0")
              ),
              span({
                class: "results-q-text",
                dangerouslySetInnerHTML: { __html: question.question }
              }),
              span(
                { class: "results-q-accuracy" },
                `${Math.round(question.accuracy * 100)}%`
              ),
              span(
                { class: "results-q-counts" },
                span(
                  { class: "results-count-chip is-correct" },
                  `${i18n.gettext("Correct")} ${question.correct}`
                ),
                span(
                  { class: "results-count-chip is-wrong" },
                  `${i18n.gettext("Wrong")} ${question.wrong}`
                ),
                span(
                  { class: "results-count-chip is-none" },
                  `${i18n.gettext("No answer")} ${question.noAnswer}`
                )
              )
            ),
            selected
              ? div(
                  { class: "results-q-detail" },
                  div(
                    { class: "results-detail-col" },
                    p(
                      {
                        class: "review-subtitle"
                      },
                      i18n.gettext("Answer breakdown")
                    ),
                    ol(
                      { class: "review-dist-list" },
                      question.choices.map((choice) =>
                        li(
                          {
                            class: classNames(
                              "review-dist-row",
                              choice.correct && "is-correct",
                              !choice.correct && choice.count > 0 && "is-wrong"
                            ),
                            key: choice.choiceId
                          },
                          span(
                            {
                              "aria-hidden": "true",
                              class: "review-dist-mark"
                            },
                            choice.correct ? "✓" : "✗"
                          ),
                          span({
                            class: "review-dist-answer",
                            dangerouslySetInnerHTML: { __html: choice.answer }
                          }),
                          choice.correct
                            ? span(
                                { class: "review-dist-correct" },
                                i18n.gettext("Correct")
                              )
                            : undefined,
                          span(
                            {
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
                  ),
                  div(
                    { class: "results-detail-col" },
                    p({ class: "review-subtitle" }, i18n.gettext("Players")),
                    ol(
                      { class: "review-player-list" },
                      selectedQuestionPlayers.map(
                        ({ picked, player, status, user }) =>
                          li(
                            {
                              class: "review-player",
                              key: player.playId
                            },
                            div(
                              { class: "review-who" },
                              span(
                                { class: "review-nick" },
                                `${user?.emoji || "🙂"} ${user?.nick || user?.name || ""}`
                              ),
                              picked
                                ? span(
                                    { class: "review-picked" },
                                    `${i18n.gettext("Picked")}: `,
                                    span({
                                      dangerouslySetInnerHTML: {
                                        __html: picked
                                      }
                                    })
                                  )
                                : undefined
                            ),
                            statusBadge(status, `player-${player.playId}`)
                          )
                      )
                    )
                  )
                )
              : undefined
          );
        })
      )
    )
  );
}

import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

import { BigImageDialog, useBigImage } from "../../../../lib/big-image.js";
import {
  a,
  button,
  dialog,
  div,
  fieldset,
  form,
  h1,
  h2,
  header,
  i,
  label,
  li,
  ol,
  option,
  p,
  select
} from "../../../../lib/html.js";
import { useIntl } from "../../../../lib/intl.js";
import { Loading } from "../../../../lib/loading.js";
import { Pick } from "../../../../lib/pick.js";
import { QuestionHeader } from "../../../../lib/question.js";
import { defaultThemeGradient, themeStyle } from "../../../../lib/theme.js";
import { useApiRouteWithSamePath } from "../../../../lib/use-api-route-with-same-path.js";
import { useEnhance } from "../../../../lib/use-enhance.js";
import { apiDetailsSlugIdGetOutput } from "../../../api/details/[slug]/[id]/$types.js";
import { ErrorPage } from "../../../error/+page.js";

export function DetailsSlugIdPage() {
  const { data, error, params, refresh } = useApiRouteWithSamePath({
    schema: apiDetailsSlugIdGetOutput
  });
  const intl = useIntl();
  const { bigImage, setBigImage } = useBigImage();

  const [edit, setEdit] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  const [previousEdit, setPreviousEdit] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  useEffect(() => {
    if (edit) {
      document.querySelector("input")?.focus();
    } else if (previousEdit) {
      document.getElementById("edit-" + previousEdit)?.focus();
    }
  }, [edit, previousEdit]);
  const { busy: editBusy, handleSubmit: submitEdit } = useEnhance({
    refresh: () => {
      setPreviousEdit(edit);
      setEdit(undefined);
      refresh();
    }
  });

  const [move, setMove] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  const [previousMove, setPreviousMove] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  useEffect(() => {
    if (!move && previousMove) {
      document.getElementById("move-" + previousMove)?.focus();
    }
  }, [move, previousMove]);
  const moveQuestion = data?.quiz.Question.find(({ id }) => id == move);
  const { busy: moveBusy, handleSubmit: submitMove } = useEnhance({
    refresh: () => {
      setPreviousMove(move);
      setMove(undefined);
      refresh();
    }
  });
  useEffect(() => {
    const dialog = /** @type {HTMLDialogElement | undefined} */ (
      document.querySelector("#move")
    );
    if (move) {
      if (dialog && !dialog.open) {
        dialog.show();
      }
    } else if (dialog?.open) {
      dialog.close();
    }
  }, [move]);

  const Question =
    data?.quiz.Question.sort((a, b) => a.priority - b.priority) || [];

  useTitle(data?.quiz.title || "...");

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return data
    ? div(
        { class: "px-4" },
        header(
          { class: "mt-4" },
          p(
            null,
            a(
              {
                class: "link link-secondary",
                href: `/`
              },
              intl.formatMessage({ id: "Quiz list" })
            )
          ),
          h1({ class: "font-semibold py-4 text-4xl" }, data.quiz.title),
          data.quiz.description
            ? p({ class: "mb-4" }, data.quiz.description)
            : undefined,
          p(
            null,
            data.quiz.creatorUsername,
            " ",
            new Date(data.quiz.createdAt).toLocaleDateString()
          )
        ),

        ol(
          {
            class:
              "gap-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 questions mt-4"
          },
          Question.map((question, index) => {
            const cardBody = "card-body items-center text-center";
            const cardBodyInner = h(
              Fragment,
              null,
              h(QuestionHeader, {
                edit: edit == question.id,
                image: question.Image || data.quiz.cover,
                index,
                onImageClick: setBigImage,
                question: question.question,
                thumbnail: true,
                time: question.time
              }),
              ol(
                {
                  class:
                    "card-actions grid grid-cols-1 md:grid-cols-2 gap-2 w-full"
                },
                [
                  ...question.Choice.sort((a, b) => a.priority - b.priority),
                  ...(edit == question.id
                    ? Array.from({ length: 4 })
                        .map((_, index) => ({
                          answer: "",
                          correct: 0,
                          id: index + 1
                        }))
                        .slice(question.Choice.length)
                    : [])
                ]
                  .slice(0, Math.max(4, question.Choice.length))
                  .map((choice, index) =>
                    li(
                      { key: choice.id },
                      h(Pick, {
                        answer: choice.answer,
                        correct:
                          edit == question.id ? choice.correct : undefined,
                        edit: edit == question.id,
                        index,
                        onclick: () => {
                          alert(choice.correct ? "✅" : "❌");
                        },
                        thumbnail: true
                      })
                    )
                  )
              ),
              !edit &&
                p(
                  { class: "mt-4" },
                  button(
                    {
                      class: "btn btn-secondary",
                      id: "edit-" + question.id,
                      onclick: () => {
                        setPreviousEdit(edit);
                        setEdit(question.id);
                      }
                    },
                    intl.formatMessage({ id: "Edit" })
                  ),
                  Question.length > 1 &&
                    button(
                      {
                        class: "btn btn-secondary ml-2",
                        id: "move-" + question.id,
                        onclick: () => {
                          setPreviousMove(move);
                          setMove(question.id);
                        }
                      },
                      intl.formatMessage({ id: "Move" })
                    )
                ),
              edit == question.id &&
                p(
                  { class: "mt-4" },
                  button(
                    {
                      class: classNames(
                        "btn btn-primary",
                        editBusy && "disabled"
                      )
                    },
                    intl.formatMessage({ id: "Save" })
                  ),
                  button(
                    {
                      class: classNames(
                        "btn btn-secondary ml-2",
                        editBusy && "disabled"
                      ),
                      onclick: () => {
                        setPreviousEdit(edit);
                        setEdit(undefined);
                      },
                      type: "button"
                    },
                    intl.formatMessage({ id: "Cancel" })
                  )
                )
            );

            return li(
              {
                class: classNames(
                  "card bg-center bg-cover shadow-sm",
                  defaultThemeGradient
                ),
                key: question.id,
                style: themeStyle({ theme: data.quiz.theme })
              },
              edit == question.id
                ? form(
                    {
                      action: `/api/question/${encodeURIComponent(question.id)}`,
                      class: cardBody,
                      method: "POST",
                      onsubmit: submitEdit
                    },
                    cardBodyInner
                  )
                : div({ class: cardBody }, cardBodyInner)
            );
          })
        ),
        form(
          {
            action: `/api/details/${params.slug}/${params.id}/host`,
            method: "POST"
          },
          p(
            { class: "mt-4" },
            button(
              { class: "btn btn-primary" },
              intl.formatMessage({ id: "Host quiz" })
            )
          )
        ),

        h(BigImageDialog, { bigImage, setBigImage }),

        dialog(
          {
            class: "modal transition-none",
            id: "move",
            onclose: () => {
              if (!moveBusy) {
                setPreviousMove(move);
                setMove(undefined);
              }
            }
          },
          div(
            { class: "modal-box" },
            form(
              { method: "dialog" },
              button(
                {
                  class:
                    "absolute bg-base-100 btn btn-sm btn-ghost right-2 top-2"
                },
                intl.formatMessage({ id: "Close" })
              )
            ),
            moveQuestion
              ? form(
                  {
                    action: `/api/question/${encodeURIComponent(moveQuestion.id)}/after`,
                    method: "POST",
                    onsubmit: submitMove
                  },
                  h2(
                    { class: "pr-16 text-lg" },
                    intl.formatMessage({ id: "Move" }),
                    " ",
                    i(null, moveQuestion.question)
                  ),
                  fieldset(
                    { class: "fieldset" },
                    label(
                      { class: "fieldset-legend", for: "after" },
                      intl.formatMessage({ id: "After question" })
                    ),
                    select(
                      { class: "select w-full", id: "after", name: "after" },
                      option(
                        { value: "" },
                        intl.formatMessage({ id: "To the beginning" })
                      ),
                      Question.filter(({ id }) => id != moveQuestion.id).map(
                        ({ id, question }) =>
                          option({ key: id, value: id }, question)
                      )
                    )
                  ),
                  p(
                    { class: "mt-4" },
                    button(
                      {
                        class: classNames(
                          "btn btn-primary",
                          moveBusy && "disabled"
                        )
                      },
                      intl.formatMessage({ id: "Save" })
                    )
                  )
                )
              : undefined
          ),
          form(
            { class: "modal-backdrop", method: "dialog" },
            button(null, intl.formatMessage({ id: "Close" }))
          )
        )
      )
    : h(Loading, null);
}

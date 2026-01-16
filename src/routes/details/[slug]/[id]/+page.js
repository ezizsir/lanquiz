import classNames from "classnames";
import { useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

import { ErrorPage } from "../../../+error.js";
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
  input,
  label,
  li,
  ol,
  option,
  p,
  select
} from "../../../../lib/evikit/html.js";
import { useIntl } from "../../../../lib/evikit/intl.js";
import { useApiRouteWithSamePath } from "../../../../lib/evikit/use-api-route-with-same-path.js";
import { useEnhance } from "../../../../lib/evikit/use-enhance.js";
import { Loading } from "../../../../lib/loading.js";
import { Pick } from "../../../../lib/pick.js";
import {
  questionCardTitle,
  QuestionHeader,
  questionImageOrFavicon
} from "../../../../lib/question.js";
import { defaultThemeGradient, themeStyle } from "../../../../lib/theme.js";
import { DetailsSlugIdDeletePost } from "../../../api/details/[slug]/[id]/delete/types.js";
import { DetailsSlugIdHostPost } from "../../../api/details/[slug]/[id]/host/types.js";
import {
  DetailsSlugIdGet,
  DetailsSlugIdPost
} from "../../../api/details/[slug]/[id]/types.js";
import { QuestionIdAfterPost } from "../../../api/question/[id]/after/types.js";
import { QuestionIdDeletePost } from "../../../api/question/[id]/delete/types.js";
import { QuestionIdPost } from "../../../api/question/[id]/types.js";
import { QuestionPost } from "../../../api/question/types.js";

export function DetailsSlugIdPage() {
  const { data, error } = useApiRouteWithSamePath(DetailsSlugIdGet);
  const intl = useIntl();
  const { bigImage, setBigImage } = useBigImage();

  const hostPost = useEnhance(DetailsSlugIdHostPost);

  const [edit, setEdit] = useState(false);
  const [previousEdit, setPreviousEdit] = useState(false);
  useEffect(() => {
    if (edit) {
      document.querySelector("input")?.focus();
    } else if (previousEdit) {
      document.querySelector("button")?.focus();
    }
  }, [edit, previousEdit]);
  const editPost = useEnhance(DetailsSlugIdPost, () => {
    setPreviousEdit(edit);
    setEdit(false);
  });

  const deletePost = useEnhance(DetailsSlugIdDeletePost);

  const createQuestionPost = useEnhance(QuestionPost, () => {
    function editButtons() {
      return [...document.querySelectorAll("button")].filter(({ id }) =>
        /^edit-/.test(id)
      );
    }
    const initialEditCount = editButtons().length;
    let timeout = 1000;
    const interval = setInterval(() => {
      const buttons = editButtons();
      if (buttons.length > initialEditCount || timeout-- <= 0) {
        buttons.at(-1)?.click();
        clearInterval(interval);
      }
    }, 10);
  });

  const [editQuestionId, setEditQuestionId] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  const [previousEditQuestionId, setPreviousEditQuestionId] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  useEffect(() => {
    if (editQuestionId) {
      document.querySelector("input")?.focus();
    } else if (previousEditQuestionId) {
      document.getElementById("edit-" + previousEditQuestionId)?.focus();
    }
  }, [editQuestionId, previousEditQuestionId]);
  const editQuestionPost = useEnhance(QuestionIdPost, () => {
    setPreviousEditQuestionId(editQuestionId);
    setEditQuestionId(undefined);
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
  const movePost = useEnhance(QuestionIdAfterPost, () => {
    setPreviousMove(move);
    setMove(undefined);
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

  const [remainingId, setRemainingId] = useState(
    /** @type {string | undefined} */ (undefined)
  );
  const deleteQuestionPost = useEnhance(QuestionIdDeletePost, () => {
    document.getElementById("edit-" + remainingId)?.focus();
  });

  const Question =
    data?.quiz.Question.sort((a, b) => a.priority - b.priority) || [];

  useTitle(data?.quiz.title || "...");

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return data
    ? div(
        { class: "px-4" },
        (() => {
          const headerClass = "mt-4";
          const headerInner = h(
            Fragment,
            null,
            p(
              { class: edit ? undefined : "mb-4" },
              a(
                {
                  class: "link link-secondary",
                  href: `/`
                },
                intl.formatMessage({ id: "Quiz list" })
              )
            ),

            edit
              ? fieldset(
                  { class: "fieldset" },
                  label(
                    { class: "fieldset-legend", for: "title" },
                    intl.formatMessage({ id: "Title" })
                  ),
                  input({
                    class: "input",
                    defaultValue: data.quiz.title,
                    id: "title",
                    name: "title"
                  })
                )
              : h1({ class: "font-semibold mb-4 text-4xl" }, data.quiz.title),

            edit
              ? fieldset(
                  { class: "fieldset" },
                  label(
                    { class: "fieldset-legend", for: "description" },
                    intl.formatMessage({ id: "Description" })
                  ),
                  input({
                    class: "input",
                    defaultValue: data.quiz.description,
                    id: "description",
                    name: "description"
                  })
                )
              : data.quiz.description
                ? p({ class: "mb-4" }, data.quiz.description)
                : undefined,

            p(
              { class: edit ? "mt-2" : undefined },
              data.quiz.creatorUsername,
              " ",
              new Date(data.quiz.createdAt).toLocaleDateString()
            ),

            !edit &&
              !editQuestionId &&
              p(
                { class: "flex gap-2 my-4" },
                Question.length > 0 &&
                  form(
                    {
                      action: `/api/details/${data.quiz.slug}/${data.quiz.id}/host`,
                      class: "inline",
                      method: "POST",
                      onSubmit: hostPost.onSubmit
                    },
                    button(
                      {
                        class: classNames(
                          "btn btn-primary",
                          hostPost.busy && "btn-disabled"
                        )
                      },
                      intl.formatMessage({ id: "Host quiz" })
                    )
                  ),
                button(
                  {
                    class: "btn btn-secondary",
                    onClick: () => {
                      setPreviousEdit(edit);
                      setEdit(true);
                    },
                    type: "button"
                  },
                  intl.formatMessage({ id: "Edit" })
                ),
                form(
                  {
                    action: `/api/details/${encodeURIComponent(data.quiz.slug)}/${encodeURIComponent(data.quiz.id)}/delete`,
                    class: "inline",
                    method: "POST",
                    onSubmit: (event) => {
                      event.preventDefault();
                      if (
                        confirm(intl.formatMessage({ id: "Really delete?" }))
                      ) {
                        deletePost.onSubmit(event);
                      }
                    }
                  },
                  button(
                    {
                      class: classNames(
                        "btn btn-warning",
                        deletePost.busy && "disabled"
                      )
                    },
                    intl.formatMessage({ id: "Delete" })
                  )
                )
              ),

            edit &&
              p(
                { class: "my-4" },
                button(
                  {
                    class: classNames(
                      "btn btn-primary",
                      editPost.busy && "busy"
                    )
                  },
                  intl.formatMessage({ id: "Save" })
                ),
                button(
                  {
                    class: classNames(
                      "btn btn-secondary ml-2",
                      editPost.busy && "disabled"
                    ),
                    onClick: () => {
                      setPreviousEdit(edit);
                      setEdit(false);
                    },
                    type: "button"
                  },
                  intl.formatMessage({ id: "Cancel" })
                )
              )
          );

          return edit
            ? form(
                {
                  action: `/api/details/${encodeURIComponent(data.quiz.slug)}/${encodeURIComponent(data.quiz.id)}`,
                  class: headerClass,
                  method: "POST",
                  onSubmit: editPost.onSubmit
                },
                headerInner
              )
            : header({ class: headerClass }, headerInner);
        })(),

        ol(
          {
            class:
              "gap-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 questions mt-6"
          },
          Question.map((question, index) => {
            const cardBody = "card-body items-center text-center";
            const cardBodyInner = h(
              Fragment,
              null,
              h(QuestionHeader, {
                edit: editQuestionId == question.id,
                image: questionImageOrFavicon({ image: question.Image, intl }),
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
                  ...(editQuestionId == question.id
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
                          editQuestionId == question.id
                            ? choice.correct
                            : undefined,
                        edit: editQuestionId == question.id,
                        index,
                        onClick: () => {
                          alert(choice.correct ? "✅" : "❌");
                        },
                        thumbnail: true
                      })
                    )
                  )
              ),
              !edit &&
                !editQuestionId &&
                p(
                  { class: "flex flex-wrap gap-2 mt-4" },
                  button(
                    {
                      class: "btn btn-primary",
                      id: "edit-" + question.id,
                      onClick: () => {
                        setPreviousEditQuestionId(editQuestionId);
                        setEditQuestionId(question.id);
                      }
                    },
                    intl.formatMessage({ id: "Edit" })
                  ),
                  Question.length > 1 &&
                    button(
                      {
                        class: "btn btn-secondary",
                        id: "move-" + question.id,
                        onClick: () => {
                          setPreviousMove(move);
                          setMove(question.id);
                        }
                      },
                      intl.formatMessage({ id: "Move" })
                    ),
                  form(
                    {
                      action: `/api/question/${encodeURIComponent(question.id)}/delete`,
                      method: "POST",
                      onSubmit: (event) => {
                        event.preventDefault();
                        if (
                          (question.question == "?" &&
                            !question.Choice.length) ||
                          confirm(intl.formatMessage({ id: "Really delete?" }))
                        ) {
                          let questionId;
                          for (const previous of Question) {
                            if (previous.id == question.id) {
                              break;
                            }
                            questionId = previous.id;
                          }
                          setRemainingId(questionId);
                          deleteQuestionPost.onSubmit(event);
                        }
                      }
                    },
                    button(
                      {
                        class: classNames(
                          "btn btn-warning",
                          deleteQuestionPost.busy && "disabled"
                        )
                      },
                      intl.formatMessage({ id: "Delete" })
                    )
                  )
                ),
              editQuestionId == question.id &&
                p(
                  { class: "mt-4" },
                  button(
                    {
                      class: classNames(
                        "btn btn-primary",
                        editQuestionPost.busy && "disabled"
                      )
                    },
                    intl.formatMessage({ id: "Save" })
                  ),
                  button(
                    {
                      class: classNames(
                        "btn btn-secondary ml-2",
                        editQuestionPost.busy && "disabled"
                      ),
                      onClick: () => {
                        setPreviousEditQuestionId(editQuestionId);
                        setEditQuestionId(undefined);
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
              editQuestionId == question.id
                ? form(
                    {
                      action: `/api/question/${encodeURIComponent(question.id)}`,
                      class: cardBody,
                      method: "POST",
                      onSubmit: editQuestionPost.onSubmit
                    },
                    cardBodyInner
                  )
                : div({ class: cardBody }, cardBodyInner)
            );
          }),
          li(
            { class: "card bg-primary shadow-sm" },
            form(
              {
                action: "/api/question",
                class: "card-body justify-center text-center",
                method: "POST",
                onSubmit: createQuestionPost.onSubmit
              },
              input({ name: "quizId", type: "hidden", value: data.quiz.id }),
              h2(
                null,
                button(
                  {
                    class: classNames(
                      questionCardTitle({ thumbnail: true }),
                      createQuestionPost.busy && "disabled",
                      "border-none btn btn-primary shadow-none w-full"
                    )
                  },
                  intl.formatMessage({ id: "Create question" })
                )
              )
            )
          )
        ),

        h(BigImageDialog, { bigImage, setBigImage }),

        dialog(
          {
            class: "modal transition-none",
            id: "move",
            onClose: () => {
              if (!movePost.busy) {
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
                    onSubmit: movePost.onSubmit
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
                          movePost.busy && "disabled"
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

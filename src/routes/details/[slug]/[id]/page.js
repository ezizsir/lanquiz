import classNames from "classnames";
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
  main,
  ol,
  option,
  p,
  select,
  span,
  useApi,
  useEnhance,
  useI18n
} from "evikit";
import { useMeta, useTitle } from "hoofd/preact";
import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";

import { BigImageDialog, useBigImage } from "../../../../lib/big-image.js";
import { Footer } from "../../../../lib/footer.js";
import { Loading } from "../../../../lib/loading.js";
import { Pick } from "../../../../lib/pick.js";
import {
  QuestionHeader,
  questionImageOrFavicon
} from "../../../../lib/question.js";
import { themeStyle } from "../../../../lib/theme.js";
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
import { ErrorPage } from "../../../error.js";

export function DetailsSlugIdPage() {
  const { data, error } = useApi(DetailsSlugIdGet);
  const i18n = useI18n();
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
  useMeta({
    content: data
      ? `${
          data.quiz.description
            ? `${data.quiz.title} — ${data.quiz.description}`
            : `Free classroom quiz: ${data.quiz.title}. Host it live over local Wi-Fi with Lanquiz, a self-hosted Kahoot alternative.`
        }`.slice(0, 160)
      : "Free classroom quiz hosted live over local Wi-Fi with Lanquiz, a self-hosted Kahoot alternative for teachers.",
    name: "description"
  });
  useMeta({
    content: data
      ? `classroom quiz, ${data.quiz.title}, quiz questions, host quiz, Lanquiz`
      : "classroom quiz, host quiz, Lanquiz",
    name: "keywords"
  });

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return data
    ? div(
        { class: "shell" },
        header(
          { class: "topbar" },
          a(
            { class: "brand", href: "/" },
            span({ "aria-hidden": "true", class: "brand-mark" }),
            "Lanquiz"
          ),
          a({ class: "back-link", href: "/" }, i18n.gettext("Quiz list"))
        ),
        main(
          { class: "flex-1" },
          edit
            ? form(
                {
                  action: `/api/details/${encodeURIComponent(data.quiz.slug)}/${encodeURIComponent(data.quiz.id)}`,
                  method: "POST",
                  onSubmit: editPost.onSubmit
                },
                header(
                  { class: "page-head quiz-head" },
                  fieldset(
                    { class: "fieldset w-full" },
                    label(
                      { class: "fieldset-legend", for: "title" },
                      i18n.gettext("Title")
                    ),
                    input({
                      class: "input w-full",
                      defaultValue: data.quiz.title,
                      id: "title",
                      name: "title"
                    })
                  ),
                  fieldset(
                    { class: "fieldset mt-3 w-full" },
                    label(
                      { class: "fieldset-legend", for: "description" },
                      i18n.gettext("Description")
                    ),
                    input({
                      class: "input w-full",
                      defaultValue: data.quiz.description,
                      id: "description",
                      name: "description"
                    })
                  ),
                  p(
                    { class: "quiz-meta mt-4" },
                    data.quiz.creatorUsername,
                    span({ "aria-hidden": "true", class: "dot" }),
                    new Date(data.quiz.createdAt).toLocaleDateString()
                  ),
                  p(
                    { class: "actions" },
                    button(
                      {
                        class: classNames(
                          "btn btn-primary",
                          editPost.busy && "btn-disabled"
                        )
                      },
                      i18n.gettext("Save")
                    ),
                    button(
                      {
                        class: classNames(
                          "btn btn-quiet",
                          editPost.busy && "btn-disabled"
                        ),
                        onClick: () => {
                          setPreviousEdit(edit);
                          setEdit(false);
                        },
                        type: "button"
                      },
                      i18n.gettext("Cancel")
                    )
                  )
                )
              )
            : header(
                { class: "page-head quiz-head" },
                p(
                  { class: "quiz-meta" },
                  data.quiz.creatorUsername,
                  span({ "aria-hidden": "true", class: "dot" }),
                  new Date(data.quiz.createdAt).toLocaleDateString()
                ),
                h1({ class: "page-title" }, data.quiz.title),
                data.quiz.description
                  ? p({ class: "page-sub" }, data.quiz.description)
                  : undefined,
                !editQuestionId
                  ? div(
                      { class: "actions" },
                      Question.length > 0
                        ? form(
                            {
                              action: `/api/details/${data.quiz.slug}/${data.quiz.id}/host`,
                              method: "POST",
                              onSubmit: hostPost.onSubmit
                            },
                            button(
                              {
                                class: classNames(
                                  "btn btn-primary btn-lg",
                                  hostPost.busy && "btn-disabled"
                                )
                              },
                              i18n.gettext("Host quiz")
                            )
                          )
                        : undefined,
                      button(
                        {
                          class: "btn btn-quiet",
                          onClick: () => {
                            setPreviousEdit(edit);
                            setEdit(true);
                          },
                          type: "button"
                        },
                        i18n.gettext("Edit")
                      ),
                      form(
                        {
                          action: `/api/details/${encodeURIComponent(data.quiz.slug)}/${encodeURIComponent(data.quiz.id)}/delete`,
                          method: "POST",
                          onSubmit: (event) => {
                            event.preventDefault();
                            if (confirm(i18n.gettext("Really delete?"))) {
                              deletePost.onSubmit(event);
                            }
                          }
                        },
                        button(
                          {
                            class: classNames(
                              "btn btn-danger",
                              deletePost.busy && "btn-disabled"
                            )
                          },
                          i18n.gettext("Delete")
                        )
                      )
                    )
                  : undefined
              ),

          ol(
            { class: "q-grid" },
            Question.map((question, index) => {
              const editing = editQuestionId == question.id;
              const cardBodyInner = h(
                Fragment,
                null,
                h(QuestionHeader, {
                  edit: editing,
                  image: questionImageOrFavicon({
                    i18n,
                    image: question.image
                  }),
                  imageAlt: question.image?.alt,
                  imageRemovable: !!question.image,
                  index,
                  onImageClick: setBigImage,
                  question: question.question,
                  thumbnail: true,
                  time: question.time
                }),
                ol(
                  { class: "q-choices q-choices-card" },
                  [
                    ...question.Choice.slice().sort(
                      (a, b) => a.priority - b.priority
                    ),
                    ...(editing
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
                        { class: "contents", key: choice.id },
                        h(Pick, {
                          answer: choice.answer,
                          correct: editing ? choice.correct : undefined,
                          edit: editing,
                          index,
                          onClick: () => {
                            alert(choice.correct ? "✅" : "❌");
                          },
                          thumbnail: true
                        })
                      )
                    )
                ),
                !edit && !editQuestionId
                  ? p(
                      { class: "q-card-actions" },
                      button(
                        {
                          class: "btn btn-quiet btn-sm",
                          id: "edit-" + question.id,
                          onClick: () => {
                            setPreviousEditQuestionId(editQuestionId);
                            setEditQuestionId(question.id);
                          }
                        },
                        i18n.gettext("Edit")
                      ),
                      Question.length > 1 &&
                        button(
                          {
                            class: "btn btn-quiet btn-sm",
                            id: "move-" + question.id,
                            onClick: () => {
                              setPreviousMove(move);
                              setMove(question.id);
                            }
                          },
                          i18n.gettext("Move")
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
                              confirm(i18n.gettext("Really delete?"))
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
                              "btn btn-danger btn-sm",
                              deleteQuestionPost.busy && "btn-disabled"
                            )
                          },
                          i18n.gettext("Delete")
                        )
                      )
                    )
                  : undefined,
                editing
                  ? p(
                      { class: "q-card-actions" },
                      button(
                        {
                          class: classNames(
                            "btn btn-primary",
                            editQuestionPost.busy && "btn-disabled"
                          )
                        },
                        i18n.gettext("Save")
                      ),
                      button(
                        {
                          class: classNames(
                            "btn btn-quiet",
                            editQuestionPost.busy && "btn-disabled"
                          ),
                          onClick: () => {
                            setPreviousEditQuestionId(editQuestionId);
                            setEditQuestionId(undefined);
                          },
                          type: "button"
                        },
                        i18n.gettext("Cancel")
                      )
                    )
                  : undefined
              );

              return li(
                {
                  class: classNames("paper q-card", editing && "is-editing"),
                  key: question.id,
                  style: themeStyle({ theme: data.quiz.theme })
                },
                editing
                  ? form(
                      {
                        action: `/api/question/${encodeURIComponent(question.id)}`,
                        class: "q-card-body",
                        enctype: "multipart/form-data",
                        method: "POST",
                        onSubmit: editQuestionPost.onSubmit
                      },
                      cardBodyInner
                    )
                  : div({ class: "q-card-body" }, cardBodyInner)
              );
            }),
            li(
              { class: "q-card-new" },
              form(
                {
                  action: "/api/question",
                  class: "flex justify-center text-center",
                  method: "POST",
                  onSubmit: createQuestionPost.onSubmit
                },
                input({ name: "quizId", type: "hidden", value: data.quiz.id }),
                h2(
                  null,
                  button(
                    {
                      class: classNames(
                        createQuestionPost.busy && "btn-disabled",
                        "create-question-btn"
                      )
                    },
                    i18n.gettext("Create question")
                  )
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
                { class: "btn btn-quiet btn-sm absolute right-3 top-3" },
                i18n.gettext("Close")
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
                    i18n.gettext("Move"),
                    " ",
                    i(null, moveQuestion.question)
                  ),
                  fieldset(
                    { class: "fieldset" },
                    label(
                      { class: "fieldset-legend", for: "after" },
                      i18n.gettext("After question")
                    ),
                    select(
                      { class: "select w-full", id: "after", name: "after" },
                      option({ value: "" }, i18n.gettext("To the beginning")),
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
                          movePost.busy && "btn-disabled"
                        )
                      },
                      i18n.gettext("Save")
                    )
                  )
                )
              : undefined
          ),
          form(
            { class: "modal-backdrop", method: "dialog" },
            button(null, i18n.gettext("Close"))
          )
        ),

        h(Footer, null)
      )
    : h(Loading, null);
}

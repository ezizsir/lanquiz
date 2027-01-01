import {
  a,
  button,
  div,
  fieldset,
  form,
  h1,
  header,
  input,
  label,
  main,
  p,
  span,
  useI18n
} from "evikit";
import { useMeta, useTitle } from "hoofd/preact";
import { h } from "preact";

import { Footer } from "../../lib/footer.js";

export function CreatePage() {
  const i18n = useI18n();
  useTitle(i18n.gettext("Create quiz") + " — Lanquiz");
  useMeta({
    content:
      "Create a multiple-choice or true/false classroom quiz with timed questions, photos and up to four answers, then host it live over the school Wi-Fi with Lanquiz.",
    name: "description"
  });
  useMeta({
    content:
      "quiz editor, classroom quiz maker, create quiz, multiple choice quiz, teacher quiz tool, Lanquiz",
    name: "keywords"
  });
  return div(
    { class: "shell shell-narrow" },
    header(
      { class: "topbar" },
      a(
        { class: "brand", href: "/" },
        span({ "aria-hidden": "true", class: "brand-mark" }),
        "Lanquiz"
      ),
      a({ class: "back-link", href: `/` }, i18n.gettext("Quiz list"))
    ),
    main(
      { class: "flex-1" },
      header(
        { class: "page-head" },
        h1({ class: "page-title" }, i18n.gettext("Create"))
      ),
      form(
        {
          action: "/api/create",
          class: "paper form-stack p-5 sm:p-7",
          method: "POST"
        },
        fieldset(
          { class: "fieldset" },
          label(
            { class: "fieldset-legend", for: "title" },
            i18n.gettext("Title")
          ),
          input({
            class: "input w-full",
            id: "title",
            name: "title",
            placeholder: i18n.gettext("IT Start Lesson 4 EN"),
            required: true
          })
        ),
        fieldset(
          { class: "fieldset" },
          label(
            { class: "fieldset-legend", for: "description" },
            i18n.gettext("Description")
          ),
          input({
            class: "input w-full",
            id: "description",
            name: "description",
            placeholder: i18n.gettext("Cybersecurity basics")
          })
        ),
        fieldset(
          { class: "fieldset" },
          label(
            { class: "fieldset-legend", for: "creatorUsername" },
            i18n.gettext("Author")
          ),
          input({
            class: "input w-full",
            id: "creatorUsername",
            name: "creatorUsername",
            pattern: "[A-Za-z][A-Za-z0-9]+",
            placeholder: "nykula",
            required: true
          })
        ),
        p(
          { class: "form-actions" },
          button(
            { class: "btn btn-primary btn-lg" },
            i18n.gettext("Create quiz")
          )
        )
      )
    ),
    h(Footer, null)
  );
}

import { h } from "preact";
import Helmet from "preact-helmet";
import { useRoute } from "preact-iso";

import { getLang } from "../../lib/lang.js";

export function ImportPage() {
  const { params } = useRoute();
  const t = getLang(params.lang);
  return h(
    "div",
    null,
    h(Helmet, { title: t("Import quiz") }),
    h(
      "p",
      null,
      h("a", { href: `/${encodeURIComponent(params.lang)}` }, t("Quiz list")),
    ),
    h("h1", null, t("Import")),
    h(
      "form",
      {
        action: `/${encodeURIComponent(params.lang)}/api/import`,
        method: "POST",
      },
      h(
        "p",
        null,
        h("label", { for: "quizId" }, t("URL")),
        " ",
        h("input", { id: "quizId", name: "quizId", type: "url" }),
      ),
      h("p", null, t("or")),
      h(
        "p",
        null,
        h("label", { for: "search" }, t("Search")),
        " ",
        h("input", {
          id: "search",
          name: "search",
          placeholder: "unity beginner lesson 11",
        }),
        h(
          "p",
          null,
          h("label", { for: "author" }, t("Author")),
          " ",
          h("input", { id: "author", name: "author", placeholder: "nykula" }),
        ),
      ),
      h("button", null, t("Import quiz")),
    ),
  );
}

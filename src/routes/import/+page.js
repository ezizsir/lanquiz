import { h } from "preact";
import Helmet from "preact-helmet";
import { useRoute } from "preact-iso";

import { a, button, div, form, h1, input, label, p } from "../../lib/html.js";
import { getLang } from "../../lib/lang.js";

export function ImportPage() {
  const { params } = useRoute();
  const t = getLang(params.lang);
  return div(
    null,
    h(Helmet, { title: t("Import quiz") }),
    p(null, a({ href: `/${encodeURIComponent(params.lang)}` }, t("Quiz list"))),
    h1(null, t("Import")),
    form(
      {
        action: `/${encodeURIComponent(params.lang)}/api/import`,
        method: "POST"
      },
      p(
        null,
        label({ for: "quizId" }, t("URL")),
        " ",
        input({ id: "quizId", name: "quizId", type: "url" })
      ),
      p(null, t("or")),
      p(
        null,
        label({ for: "search" }, t("Search")),
        " ",
        input({
          id: "search",
          name: "search",
          placeholder: "unity beginner lesson 11"
        }),
        p(
          null,
          label({ for: "author" }, t("Author")),
          " ",
          input({ id: "author", name: "author", placeholder: "nykula" })
        )
      ),
      button(null, t("Import quiz"))
    )
  );
}

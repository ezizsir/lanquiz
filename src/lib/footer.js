import { a, p } from "evikit";

export function Footer() {
  return p(
    { class: "footer-note" },
    a(
      {
        class: "footer-link",
        href: "https://codeberg.org/nykula/lanquiz",
        rel: "noopener noreferrer",
        target: "_blank"
      },
      "Lanquiz"
    ),
    " · ",
    a(
      {
        class: "footer-link",
        href: "https://github.com/ezizsir/lanquiz",
        rel: "noopener noreferrer",
        target: "_blank"
      },
      "Source code"
    )
  );
}

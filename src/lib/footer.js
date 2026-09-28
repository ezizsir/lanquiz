import { a, p } from "evikit";

export function Footer() {
  return p(
    { class: "my-4 px-4" },
    a(
      {
        class: "link link-secondary",
        href: "https://codeberg.org/nykula/lanquiz",
        rel: "noopener noreferrer",
        target: "_blank"
      },
      "Lanquiz"
    )
  );
}

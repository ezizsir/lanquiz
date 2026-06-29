import { ok } from "node:assert";
import test from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { hydrate, Router } from "../../lib/evikit/index.js";
import { jsdom, temporary } from "../../lib/test.js";
import { ErrorPage } from "../../routes/error.js";

test("Show the language chosen by the user in browser settings", async () => {
  const { origin } = await temporary({ api });
  await jsdom(`${origin}/`);

  Object.defineProperty(window.navigator, "language", {
    get() {
      return "uk";
    }
  });
  Object.defineProperty(window.navigator, "languages", {
    get() {
      return ["uk", "en"];
    }
  });

  /** @param {{ dehydratedState?: ReturnType<import("../../lib/evikit/query.js").dehydrate> | undefined, i18n: ReturnType<import("../../lib/evikit/i18n.js").useI18n> }} props */
  function App({ dehydratedState, i18n }) {
    return h(
      Router,
      { dehydratedState, i18n },
      h(Route, { component: ErrorPage, default: true })
    );
  }
  await hydrate(App, "body");
  ok(
    [...document.querySelectorAll("*")].find(({ textContent }) =>
      /[а-я]/i.test(textContent)
    )
  );
});

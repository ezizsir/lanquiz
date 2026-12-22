import "urlpattern-polyfill";
import { fireEvent, render, waitFor } from "@testing-library/preact";
import {
  button,
  form,
  getI18n,
  h1,
  input,
  label,
  Router,
  useApi,
  useEnhance
} from "evikit";
import { endpoint, json, redirect, route, router } from "evikit/server";
import { deepEqual, ok } from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";
import { file, object, optional, string } from "valibot";

import { jsdom, temporary } from "../../lib/testing.js";

test("Send multipart not urlencoded when there's a file", async () => {
  const done = randomBytes(8).toString("hex");
  const fieldLabel = randomBytes(8).toString("hex");
  const fieldName = randomBytes(8).toString("hex");
  const content = randomBytes(8).toString("hex");
  const filename = randomBytes(8).toString("hex");

  const HomeGet = {
    input: object({ done: optional(string()) }), // Cookie.
    outputs: { 200: object({ done: optional(string()) }) }
  };

  const HomePost = {
    input: object({ [fieldName]: file() }),
    outputs: { 302: string() }
  };

  function api() {
    return router(
      { pkg: { name: randomBytes(8).toString("hex"), version: "1.0.0" } },
      route("/api", {
        get: endpoint(HomeGet, async ({ input }) => json(input)),
        post: endpoint(HomePost, async ({ input }) => {
          deepEqual(input[fieldName]?.name, filename);
          deepEqual(await input[fieldName]?.text(), content);
          return redirect("/", 302, {
            cookies: { done: { value: done } }
          });
        })
      })
    );
  }

  function HomePage() {
    const { data } = useApi(HomeGet);
    const { onSubmit } = useEnhance(HomePost);

    return data?.done
      ? h1(null, data.done)
      : form(
          {
            action: "/api",
            enctype: "multipart/form-data",
            method: "post",
            onSubmit
          },
          label({ for: fieldName }, fieldLabel),
          input({ id: fieldName, name: fieldName, type: "file" }),
          button(null)
        );
  }

  deepEqual(
    api().openapi.paths["/api"]?.["post"]?.requestBody?.content[
      "multipart/form-data"
    ]?.schema.properties[fieldName],
    { format: "binary", type: "string" }
  );

  const { origin } = await temporary({ api });
  const i18n = await getI18n();

  await jsdom(`${origin}/`);
  const document = render(
    h(Router, { i18n }, h(Route, { component: HomePage, path: "/" }))
  );
  const field = document.getByLabelText(fieldLabel);
  Object.defineProperty(field, "files", {
    value: [new File([content], filename)]
  });
  const formElement = field.closest("form");
  ok(formElement);
  fireEvent.submit(formElement);
  await waitFor(() => document.getByText(done));
});

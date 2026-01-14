# EviKit

[Preact](https://preactjs.com/) SSR framework using [Express](https://expressjs.com/) and [Vite](https://vite.dev/). For small web apps hosted on a VPS or in local network.

**FIXME** This is a **planned** API. It's implemented inside the [Lanquiz](https://codeberg.org/nykula/lanquiz) repo, but isn't exported as a package yet.

Vite is a good foundation for building a server-rendered monolith SPA with an JSON API and client hydration. I made a few modules that help me build such an SPA on top of Node.js, Preact, Express and popular libraries from their ecosystems. An SPA built with EviKit can:

- For each `/path`, fetch `/api/path` and SSR the page
- Send urlencoded forms and refresh `/api/path` without a full page reload
- Validate API input and output against your schemas
- Input is: cookies + url params + body (each overrides previous if key exists)
  - Note: PHP [removed cookies from this list](https://stackoverflow.com/questions/51538622/php-ini-request-order-security-concerns#comment90071163_51538946) but I think it's ok if used carefully
- Keep fetched data between link navigations
- Show the language chosen by the user in browser settings
- Have SEO meta descriptions
- Generate API documentation with a Swagger overview
- _TODO_ Multipart forms

_TODO_ Add more simple language docs near code, don't overwhelm readers.

## Documentation

Let's see how to build a basic poll application using this framework. The application will be a site that lets people view polls, suggest their options and vote.

Our language will be standard modern JavaScript as supported by Node.js directly. This means no JSX or other extensions, except node_modules resolution.

- [Create project](#create-project)
- [Database schema](#database-schema)
- [Routing](#routing)
  - [Language negotiation](#language-negotiation)
  - [Error page](#error-page)
  - [API router](#api-router)
  - [Page router](#page-router)
  - [HTML entry point](#html-entry-point)
  - [Development server](#development-server)
  - [Production server](#production-server)
  - [HTTPS origin](#https-origin)
- [Application logic](#application-logic)
  - [Data fetching](#data-fetching)
  - [Forms](#forms)
- [Translation](#translation)
- [Styling](#styling)
- **FIXME** [Testing](#testing)
- [Linting](#linting)

### Create project

First, install dependencies:

```sh
git init mysite
cd mysite
npm init -y

# FIXME Package and install evikit.

# Routing and validation.
npm i classnames express hoofd preact preact-iso valibot
npm i -D cross-env vite vite-bundle-analyzer

# Database.
npm i better-sqlite3 drizzle-orm drizzle-valibot
npm i -D drizzle-kit

# API documentation.
npm i swagger-ui-express

# Type safety.
npm i -D @types/better-sqlite3 @types/express @types/node typescript
```

Second, configure strict JSDoc type checking using TypeScript at `tsconfig.json`:

```json
{
  "compilerOptions": {
    "allowJs": true,
    "checkJs": true,
    "noEmit": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "module": "nodenext",
    "skipLibCheck": true,
    "sourceMap": true,
    "strict": true,
    "moduleResolution": "nodenext",
    "noImplicitAny": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  },
  "include": ["*.js", "src/**/*"],
  "exclude": ["index.js"]
}
```

**TODO** Change to `npx tsc --init --allowJs --checkJs --noEmit --esModuleInterop`?

### Database schema

Let's start by modelling a relational database schema. We have a question with multiple text choice options. Create `src/lib/server/db/schema.js`:

```js
import { relations } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const QuestionTable = sqliteTable("Question", {
  createdAt: integer("createdAt").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  text: text("text").notNull()
});

export const QuestionRelations = relations(QuestionTable, ({ many }) => ({
  Choice: many(ChoiceTable)
}));

export const ChoiceTable = sqliteTable("Choice", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  questionId: text("id").notNull(),
  text: text("text").notNull(),
  votes: integer("votes").notNull()
});

export const ChoiceRelations = relations(ChoiceTable, ({ one }) => ({
  Question: one(QuestionTable, {
    fields: [ChoiceTable.questionId],
    references: [QuestionTable.id]
  })
}));
```

Configure automatic migrations at `drizzle.config.js`:

```sh
export default defineConfig({
  dbCredentials: { url: "data/local.db" },
  dialect: "sqlite",
  schema: "./src/lib/server/db/schema.js",
  strict: true,
  verbose: true
});
```

Load migrations into your database:

```sh
npx drizzle-kit push
```

You can add this command as `db:push` script in your `package.json`.

Export the database at `src/lib/server/db/index.js`:

```js
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import * as schema from "./schema.js";

export const db = drizzle(new Database("data/local.db"), { schema });
```

### Routing

#### Language negotiation

Configure languages you're going to accept at `src/lib/accept.js`:

```js
import acceptLanguage from "accept-language";

export function acceptLanguages() {
  acceptLanguage.languages(["en", "uk"]);
}
```

#### Error page

Code an error page at `src/routes/error/+page.js`:

```js
import { a, h1, main, p, useIntl, useStatus } from "evikit";

export function ErrorPage({ children, error }) {
  const intl = useIntl();
  const status = useStatus({ error });
  useMeta({ content: "noindex", name: "robots" });
  useTitle(status);

  return main(
    p(
      { class: "nav" },
      a({ href: `/` }, intl.formatMessage({ id: "Questions" }))
    ),
    h1({ class: "title" }, status),
    children
  );
}
```

#### API router

**TODO** Rename apiRouter to api, api/router.js to api/index.js?

Add an API router at `src/routes/api/router.js` (uncomment the routes one by one when we add them later):

```js
import { Endpoint } from "evikit/server";
import express from "express";
import swaggerUi from "swagger-ui-express";

import pkg from "../../../package.json" with { type: "json" };
import { acceptLanguage } from "../../lib/accept.js";
// import { apiHomeServer } from "./+server.js";
// import { apiChoiceServer } from "./choice/+server.js";
// import { apiQuestionIdServer } from "./question/[id]/+server.js";
// import { apiVoteServer } from "./vote/+server.js";

acceptLanguages();

export function apiRouter() {
  const app = express();

  const { routing } = Endpoint.routing(app, {
    // "/api": apiHomeServer,
    // "/api/choice": apiChoiceServer,
    // "/api/question/:id": apiQuestionIdServer,
    // "/api/vote": apiVoteServer
  });

  const documentation = Endpoint.documentation({
    routing,
    serverUrl: process.env.ORIGIN || "",
    title: pkg.name,
    version: pkg.version
  });
  app.get("/openapi.json", (_, res) => res.json(documentation));
  app.use("/openapi", swaggerUi.serve, swaggerUi.setup(documentation));

  return app;
}
```

#### Page router

**TODO** Rename SsrProvider to PageRouter?

Add a Preact router at `src/index.js` (uncomment the routes one-by-one when we add them later):

```js
import { hydrate, ssr, SsrProvider } from "evikit";
import { h } from "preact";
import { Route } from "preact-iso";

import { acceptLanguage } from "./lib/accept.js";
// import { HomePage } from "./routes/+page.js";
import { ErrorPage } from "./routes/error/+page.js";
// import { QuestionPage } from "./routes/question/+page.js";

acceptLanguages();

export function App({ dehydratedState, intl }) {
  return h(
    SsrProvider,
    { dehydratedState, intl },
    // h(Route, { component: HomePage, path: "/" }),
    // h(Route, { component: QuestionPage, path: "/question/:id" }),
    h(Route, { component: ErrorPage, default: true })
  );
}

export async function prerender(data) {
  return await ssr({ App, data });
}

hydrate({ App, renderTarget: "#app" });
```

#### HTML entry point

Make an HTML template `index.html`, leaving placeholders for server-rendered content:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark light" />
    <!--app-head-->
  </head>
  <body>
    <div id="app"><!--app-html--></div>
    <script prerender type="module" src="/src/index.js"></script>
  </body>
</html>
```

#### Development server

Setup Vite at `vite.config.js`:

```js
import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { analyzer } from "vite-bundle-analyzer";

import { apiRouter } from "./src/routes/api/router.js";

export default defineConfig({
  analyzer({ analyzerMode: "static" }),
  build: { emptyOutDir: false },
  plugins: [
    {
      configureServer(server) {
        server.middlewares.use(apiRouter());
      },
      name: "configure-server"
    },
    preact({ prerender: { enabled: true, renderTarget: "#app" } })
  ]
});
```

The following commands should work now:

```sh
# Run dev server with hot reload for Preact and full restart on API change.
npx vite dev

# Build server and client for production.
npx tsc
npx vite build --ssr src/index.js
npx vite build
```

You can add these commands (without npx) as `dev` and `build` scripts to your `package.json`.

#### Production server

Add production server at `index.js`:

```js
import { Endpoint } from "evikit/server";
import express from "express";
import { readFile } from "node:fs/promises";

import { prerender } from "./dist/index.js";
import { apiRouter } from "./routes/api/router.js";

const app = express();
app.use(apiRouter());
app.use("/", express.static("./dist", { index: false, redirect: false }));

const port = Number(process.env.PORT) || 5173;
Endpoint.production({
  app,
  html: await readFile("./dist/index.html", "utf-8"),
  origin: process.env.ORIGIN || `http://localhost:${port}`,
  port,
  prerender
});
```

Configure port in `.env`:

```ini
ORIGIN=http://localhost:8000
PORT=8000
```

Run it:

```sh
npx cross-env NODE_ENV=production node --env-file=.env index.js
```

You can add this command (without npx) as `preview` script to your `package.json`.

To see what your biggest dependencies are, analyze bundle size stats at http://localhost:8000/stats.html.

#### HTTPS origin

When you host your app on a domain and add a reverse proxy with HTTPS, such as Apache with [mod_md](https://httpd.apache.org/docs/2.4/mod/mod_md.html) enabled, change `ORIGIN` to your public address but keep your local `PORT` the same in `.env`:

```ini
ORIGIN=https://example.org
PORT=8000
```

### Application logic

#### Data fetching

We want a home page that lists all questions. It will consist of a JSON API server endpoint and an isomorphic route.

Declare API input and output types in `src/routes/api/types.js`:

```js
import { createSelectSchema } from "drizzle-valibot";
import { array, object, string } from "valibot";

import * as schema from "../../lib/server/db/schema.js";

export const apiHomeGetInput = object({
  // `lang` comes from the accept-language header.
  // Falls back to "en" if not found in your acceptLanguages.
  lang: string()
});

export const apiHomeGetOutput = object({
  Question: array(createSelectSchema(schema.QuestionTable))
});
```

**TODO** Rename Endpoint.build to Server.endpoint?

Code the API server endpoint in `src/routes/api/+server.js`:

```js
import { Endpoint } from "evikit/server";

import { db } from "../../lib/server/db/index.js";

export const apiHomeServer = {
  get: Endpoint.build({
    input: { schema: apiHomeGetInput },
    outputs: [{ schema: apiHomeGetOutput, status: 200 }]
  }).handler(async ({ input }) => {
    const Question = await db.query.QuestionTable.findMany();
    return Endpoint.json({ Question });
  })
};
```

Uncomment the `/api` route in `src/routes/api/router.js`.

Render a Preact page route: `src/routes/+page.js`:

```js
import { a, h1, li, p, ul, useApiRouteWithSamePath, useIntl } from "evikit";
import { useTitle } from "hoofd/preact";

import { apiHomeGetOutput } from "./api/types.js";

export function HomePage() {
  const { data } = useApiRouteWithSamePath({ schema: apiHomeGetOutput });
  const intl = useIntl();
  useTitle(intl.formatMessage({ id: "Questions" }));

  return data
    ? data.question.length
      ? ul(
          { class: "questions" },
          questions.map((question) =>
            li(
              { key: question.id },
              a(
                { href: `/polls/${encodeURIComponent(question.id)}` },
                question.text
              )
            )
          )
        )
      : p(
          { class: "questions-empty" },
          intl.formatMessage({ id: "No polls are available" })
        )
    : h1({ class: "loading" }, intl.formatMessage({ id: "Loading..." }));
}
```

Uncomment the `HomePage` route in `src/index.js`.

#### Forms

Our question page will list one question with all its choices. It will give the user a form to vote for one of the existing choices. There will be another form for suggesting your own choice.

API input/output types: `src/routes/api/question/[id]/types.js`:

```js
import { createSelectSchema } from "drizzle-valibot";
import { array, object, string } from "valibot";

import * as schema from "../../../../lib/server/db/schema.js";

export const apiQuestionIdGetInput = object({
  id: string(),
  lang: string()
});

export const apiQuestionIdGetOutput = object({
  question: object({
    ...createSelectSchema(schema.QuestionTable).entries,
    Choice: array(createSelectSchema(schema.ChoiceTable))
  })
});
```

Server endpoint: `src/routes/api/question/[id]/+server.js`:

```js
import { getIntl } from "evikit";
import { Endpoint } from "evikit/server";
import { string } from "valibot";

import { db } from "../../../../lib/server/db/index.js";

export const apiQuestionIdServer = {
  get: Endpoint.build({
    input: { schema: apiQuestionIdGetInput },
    outputs: [
      { schema: apiQuestionIdGetOutput, status: 200 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const Question = await db.query.QuestionTable.findMany({
      with: { Choice: true }
    });
    const question = Question.find(({ id }) => id == input.id);
    if (!question) {
      return Endpoint.text(
        intl.formatMessage({ id: "Question does not exist" }),
        404
      );
    }
    return Endpoint.json({ question });
  })
};
```

Uncomment the `/question/:id` route in `src/routes/api/router.js`.

Preact page route: `src/routes/question/[id]/+page.js`:

```js
import classNames from "classnames";
import { h1, main, useApiRouteWithSamePath, useEnhance, useIntl } from "evikit";
import { useTitle } from "hoofd/preact";
import { h } from "preact";

export function QuestionIdPage() {
  const { data, error, refresh } = useApiRouteWithSamePath({
    schema: apiQuestionIdGetOutput
  });
  const vote = useEnhance({ refresh });
  const suggest = useEnhance({ refresh });
  const intl = useIntl();
  const title = data?.question.text || intl.formatMessage({ id: "Loading..." });
  useTitle(title);

  if (!data && error) {
    return h(ErrorPage, { error });
  }

  return main(
    h1({ class: "title" }, title)

    // VOTE_FORM: replace with form view from the "Vote for choice" section.

    // SUGGEST_FORM: replace with form view from the "Suggest own option" section.
  );
}
```

Uncomment the `QuestionIdPage` route in `src/index.js`.

##### Suggest own option

Types: `src/routes/api/choice/types.js`:

```js
import { object, string } from "valibot";

export const apiChoicePostInput = object({
  lang: string(),
  questionId: string(),
  text: string()
});
```

Server endpoint: `src/routes/api/choice/+server.js`:

```js
import { getIntl } from "evikit";
import { Endpoint } from "evikit/server";
import { object, string } from "valibot";

import { db } from " ../../../lib/server/db/index.js";

export const apiChoiceServer = {
  post: Endpoint.build({
    input: { schema: apiChoicePostInput },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);

    const Question = await db.query.QuestionTable.findMany();
    const question = Question.find(({ id }) => id == input.questionId);
    if (!question) {
      return Endpoint.text(
        intl.formatMessage({ id: "Question does not exist" }),
        400
      );
    }

    const [{ id }] = await db
      .insert(ChoiceTable)
      .values({ questionId: question.id, text: input.text, votes: 1 })
      .returning();

    return Endpoint.redirect(
      `/question/${encodeURIComponent(question.id)}`,
      302,
      {
        cookies: {
          // Note: just an example. Use cookies sparingly, e.g. for session id.
          ownSuggestionId: id
        }
      }
    );
  })
};
```

Uncomment the `/api/choice` route in `src/routes/api/router.js`.

Code a form view in place of `SUGGEST_FORM` in `src/routes/question/[id]/+page.js`:

```js
import { button, form, h2, input, label } from "evikit";

// ...

form(
  { action: "/api/choice", method: "POST" },
  input({ name: "questionId", type: "hidden", value: data?.question.id }),
  h2({ class: "heading" }, intl.formatMessage({ id: "Own choice" })),
  p(
    { class: "fieldset" },
    label({ for: "text" }, intl.formatMessage({ id: "Text" })),
    input({ id: "text", name: "text" })
  ),
  button(
    { class: classNames("btn", suggest.busy && "btn-disabled") },
    intl.formatMessage({ id: "Suggest" })
  )
);
```

##### Vote for choice

Types: `src/routes/api/vote/types.js`:

```js
import { object, optional, string } from "valibot";

export const apiQuestionIdVotePostInput = object({
  choiceId: string(),
  lang: string(),
  ownSuggestionId: optional(string()) // Coming from cookie.
});
```

Server endpoint: `src/routes/api/vote/+server.js`:

```js
import { getIntl } from "evikit";
import { Endpoint } from "evikit/server";
import { string } from "valibot";

import { db } from "../../../../../lib/server/db/index.js";

export const apiVoteServer = {
  post: Endpoint.build({
    input: { schema: apiQuestionIdVotePostInput },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);

    if (input.choiceId == input.ownSuggestionId) {
      return Endpoint.text(
        intl.formatMessage({
          id: "You suggested this choice, it already has your vote"
        }),
        400
      );
    }

    const Choice = await db.query.ChoiceTable.findMany();
    const choice = Choice.find(({ id }) => id == input.choiceId);
    if (!choice) {
      return Endpoint.text(
        intl.formatMessage({ id: "You didn't select a choice" }),
        400
      );
    }

    await db
      .update(ChoiceTable)
      .set({ votes: choice.votes + 1 })
      .where(eq(ChoiceTable.id, choice.id));

    return Endpoint.redirect(
      `/question/${encodeURIComponent(question.id)}`,
      302
    );
  })
};
```

Uncomment the `/api/vote` route in `src/routes/api/router.js`.

Code a form view in place of `VOTE_FORM` in `src/routes/question/[id]/+page.js`:

```js
import { button, form, input, label, li, ul } from "evikit";

// ...

form(
  { action: "/api/vote", method: "POST", onSubmit: vote.handleSubmit },
  ul(
    { class: "choices" },
    data?.question.Choice.map((choice) =>
      li(
        { key: choice.id },
        input({ id: choice.id, name: "choiceId", type: "radio" }),
        label({ for: choice.id }, choice.text)
      )
    )
  ),
  button(
    { class: classNames("btn", vote.busy && "btn-disabled") },
    intl.formatMessage({ id: "Vote" })
  )
);
```

### Translation

Add `lang/uk.json`:

```json
{
  "Questions": "Питання",
  "No polls are available": "Опитування недоступні",
  "Loading...": "Завантаження...",
  "Question does not exist": "Питання не існує",
  "Vote": "Проголосувати",
  "Own choice": "Власний вибір",
  "Text": "Текст",
  "Suggest": "Запропонувати",
  "You didn't select a choice": "Ви не зробили вибір",
  "You didn't enter text": "Ви не ввели тексту",
  "You suggested this choice, it already has your vote": "Ви запропонували цей варіант, він уже має ваш голос"
}
```

Change `src/lib/accept.js` like this:

```js
import acceptLanguage from "accept-language";
import { setMessages } from "evikit";

import uk from "../../lang/uk.json" with { type: "json" };

export function acceptLanguages() {
  acceptLanguage.languages(["en", "uk"]);
  setMessages(async (lang) =>
    lang == "uk"
      ? uk
      : Object.fromEntries(Object.keys(uk).map((key) => [key, key]))
  );
}
```

You can do something more interesting and asynchronous in `setMessages`, e.g. fetch the most recent translation from a cloud translation API.

### Styling

EviKit is decoupled from styling, it's up to you how to design your app. I've had good experience with [daisyUI](https://daisyui.com/). Let's see how to set it up.

```sh
npm i -D @tailwindcss/vite daisyui
```

Add the Tailwind plugin at `vite.config.js`:

```js
import tailwindcss from "@tailwindcss/vite";
// ...

export default defineConfig({
  // ...
  plugins: [
    // ...
    tailwindcss()
  ]
});
```

Import Tailwind and daisyUI at `index.css`:

```css
@import "tailwindcss";
@plugin "daisyui";
```

Change your `index.html` like this:

```html
...
<html ... class="font-sans">
  <head>
    ...
    <link rel="stylesheet" href="/index.css" />
    <!--app-head-->
  </head>
  ...
</html>
```

Style your app however you like.

### Testing

**FIXME** A practical integration test for EviKit itself is [Lanquiz](https://codeberg.org/nykula/lanquiz), an app to host quizzes in LAN from a laptop, which is built on top of EviKit. But I haven't had time to write tests for Lanquiz yet. I'm pretty sure I'll use [jsdom](https://github.com/jsdom/jsdom). Probably wrap it all with [Vitest](https://vitest.dev/), though I've had positive experience with [Mocha](https://mochajs.org/) before.

### Linting

To automatically rearrange my whitespace and properties so that I don't have to, and to find potential mistakes, I use [ESLint](https://eslint.org/) with [Perfectionist](https://github.com/azat-io/eslint-plugin-perfectionist) plugin, [Prettier](https://github.com/prettier/prettier) and [typescript-eslint](https://typescript-eslint.io/):

```sh
npm i -D @eslint/compat @eslint/js eslint eslint-plugin-perfectionist globals typescript-eslint
npm i -D eslint-config-prettier prettier
```

My `eslint.config.js`:

```js
export default defineConfig(
  includeIgnoreFile(fileURLToPath(new URL("./.gitignore", import.meta.url))),
  js.configs.recommended,
  ...ts.configs.strict,
  ...ts.configs.stylistic,
  perfectionist.configs["recommended-natural"],
  prettier,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node }
    }
  }
);
```

Formatting command:

```sh
npx prettier --write .
npx eslint --fix .
```

Just check:

```sh
npx prettier --check .
npx eslint .
```

You can add these commands without (npx) as `format` and `lint` scripts in your `package.json`.

## License

SPDX-License-Identifier: MIT

Note: Lanquiz as a whole is AGPL-3.0-or-later. MIT is only for the framework code.

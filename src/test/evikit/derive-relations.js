import { flatten, primary, references, relations } from "evikit/db";
import { sqlite } from "evikit/sqlite";
import { deepStrictEqual, ok } from "node:assert";
import test from "node:test";
import { integer, number, object, optional, pipe, string } from "valibot";

const Image = object({
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  )
});

const Quiz = object({
  coverId: pipe(optional(string()), references(Image, "id")),
  createdAt: number(),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  slug: string(),
  themeId: pipe(optional(string()), references(Image, "id")),
  title: string()
});

const Question = object({
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  imageId: pipe(optional(string()), references(Image, "id")),
  question: string(),
  quizId: pipe(string(), references(Quiz, "id"))
});

const Choice = object({
  answer: string(),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  questionId: pipe(string(), references(Question, "id"))
});

const Host = object({
  pin: pipe(
    optional(number(), () => Math.floor(Math.random() * 1e7)),
    integer(),
    primary()
  ),
  quizId: pipe(string(), references(Quiz, "id"))
});

const Play = object({
  hostPin: pipe(number(), integer(), references(Host, "pin")),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  )
});

const schema = { Choice, Host, Image, Play, Question, Quiz };

test("Sqlite factory derives relations from schema with foreign keys.", async () => {
  const r = relations(schema);
  ok(r.Choice.questionId.Question.id.type == "references");
  ok(r.Choice.questionId.Question.id.Its == "id");
  ok(r.Question.id.Choice.questionId.type == "referencedBy");
  ok(r.Question.id.Choice.questionId.Its == "questionId");
  // @ts-expect-error Choice isn't related to Image through questionId.
  ok(!r.Choice.questionId.Image);
  ok(r.Choice.questionId.Question.id.type == "references");
  ok(r.Question.id.Choice.questionId);
  // @ts-expect-error Question isn't related to Choice through text.
  ok(!r.Question.id.Choice.text);
  ok(r.Image.id.Question.imageId.type == "referencedBy");
  // @ts-expect-error No relation between Image and Choice.
  ok(!r.Image.id.Choice);
  ok(r.Image.id.Quiz.coverId);
  // @ts-expect-error No relation on Choice through text.
  ok(!r.Choice.text);
  ok(r.Quiz.coverId.Image.id);
  ok(r.Question.quizId.Quiz.id);
  ok(r.Image.id.Quiz.coverId);

  const f = flatten(r);
  ok(f.Choice.Question.name);
  ok(f.Question.Quiz.name);
  ok(f.Image.CoverQuiz.name);
  // @ts-expect-error Image has no circular relation.
  ok(!f.Image.Image);

  const db = sqlite({ schema });
  const now = Date.now();

  const [quiz0, quiz1] = db.Quiz.upsert(
    { createdAt: now - 1e3, slug: "", title: ":)" },
    { createdAt: now, slug: "", title: "(:" }
  );
  ok(quiz0);
  ok(quiz1);

  deepStrictEqual(
    db.Quiz.select({
      where: { createdAt: { gte: now - 1e3, lt: now } }
    }).map(({ id }) => id),
    [quiz0.id]
  );

  const [host] = db.Host.upsert({ quizId: quiz0.id });
  ok(host);

  const quizzes = db.Quiz.select({
    with: {
      cover: true,
      Host: true,
      Question: { with: { Choice: true, Image: true } },
      theme: { with: { ThemeQuiz: true } }
    }
  });
  const hosts = db.Host.select({ with: { Play: true } });
  const plays = db.Play.select({ with: { Host: true } });

  // Smoke tests, focused on types.
  ok(hosts[0]);
  ok(!hosts[0].Play[0]);
  ok(!plays[0]?.Host);
  ok(quizzes[0]);
  ok(quizzes[0].title);
  ok(!quizzes[0].cover);
  ok(!quizzes[0].theme?.ThemeQuiz[0]?.id);
  ok(!quizzes[0].Question[0]?.Choice);
  const created = quizzes.filter(
    ({ id, title }) => id == quiz0.id || title == quiz1.title
  );
  db.Quiz.delete({ id: [quiz0.id, quiz1.id] });
  db.Quiz.delete({ title: created.map(({ title }) => title) });
  db.Image.select();

  // Empty props for single-entity schema must not result in "never" types.
  ok(!sqlite({ schema: { Image } }).Image.select()[0]?.id);
});

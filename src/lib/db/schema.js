import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const User = sqliteTable("User", {
  createdAt: integer("createdAt").notNull(),
  emoji: text("emoji"),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  nick: text("nick")
});

export const Image = sqliteTable("Image", {
  alt: text("alt").notNull(),
  createdAt: integer("createdAt").notNull(),
  height: integer("height").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  storageId: text("storageId").notNull(),
  width: integer("width").notNull()
});

export const Crop = sqliteTable(
  "Crop",
  {
    imageId: text("imageId")
      .primaryKey()
      .references(() => Image.id, { onDelete: "cascade", onUpdate: "cascade" }),
    originX: integer("originX").notNull(),
    originY: integer("originY").notNull(),
    targetX: integer("targetX").notNull(),
    targetY: integer("targetY").notNull()
  },
  (table) => [index("imageIdIndex").on(table.imageId)]
);

export const Quiz = sqliteTable(
  "Quiz",
  {
    coverId: text("coverId").references(() => Image.id, {
      onDelete: "set null",
      onUpdate: "set null"
    }),
    createdAt: integer("createdAt").notNull(),
    creatorUsername: text("creatorUsername").notNull(),
    description: text("description").notNull(),
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    slug: text("slug").notNull(),
    themeId: text("themeId").references(() => Image.id, {
      onDelete: "set null",
      onUpdate: "set null"
    }),
    title: text("title").notNull()
  },
  (table) => [
    index("coverIdIndex").on(table.coverId),
    index("themeIdIndex").on(table.themeId)
  ]
);

export const Question = sqliteTable(
  "Question",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    imageId: text("imageId").references(() => Image.id, {
      onDelete: "set null",
      onUpdate: "set null"
    }),
    priority: integer("priority").notNull(),
    question: text("question").notNull(),
    quizId: text("quizId")
      .notNull()
      .references(() => Quiz.id, { onDelete: "cascade", onUpdate: "cascade" }),
    time: integer("time").notNull() // milliseconds
  },
  (table) => [
    index("imageIdIndex").on(table.imageId),
    index("quizIdIndex").on(table.quizId)
  ]
);

export const Choice = sqliteTable(
  "Choice",
  {
    answer: text("answer").notNull(),
    correct: integer("correct").notNull(),
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    priority: integer("priority").notNull(),
    questionId: text("questionId")
      .notNull()
      .references(() => Question.id, {
        onDelete: "cascade",
        onUpdate: "cascade"
      })
  },
  (table) => [index("questionIdIndex").on(table.questionId)]
);

export const Host = sqliteTable(
  "Host",
  {
    createdAt: integer("createdAt").notNull(),
    pin: integer("pin")
      .primaryKey()
      .$defaultFn(() => Math.floor(Math.random() * 1e7)),
    quizId: text("quizId")
      .notNull()
      .references(() => Quiz.id, { onDelete: "cascade", onUpdate: "cascade" })
  },
  (table) => [index("quizIdIndex").on(table.quizId)]
);

export const Play = sqliteTable(
  "Play",
  {
    createdAt: integer("createdAt").notNull(),
    hostPin: integer("hostPin")
      .notNull()
      .references(() => Host.pin, { onDelete: "cascade", onUpdate: "cascade" }),
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => User.id, { onDelete: "cascade", onUpdate: "cascade" })
  },
  (table) => [
    index("hostPinIndex").on(table.hostPin),
    index("userIdIndex").on(table.userId)
  ]
);

export const Ask = sqliteTable(
  "Ask",
  {
    createdAt: integer("createdAt").notNull(),
    hostPin: integer("hostPin")
      .notNull()
      .references(() => Host.pin, { onDelete: "cascade", onUpdate: "cascade" }),
    questionId: text("questionId")
      .notNull()
      .references(() => Question.id, {
        onDelete: "cascade",
        onUpdate: "cascade"
      })
  },
  (table) => [
    index("hostPinIndex").on(table.hostPin),
    index("questionIdIndex").on(table.questionId)
  ]
);

export const Pick = sqliteTable(
  "Pick",
  {
    choiceId: text("choiceId")
      .notNull()
      .references(() => Choice.id, {
        onDelete: "cascade",
        onUpdate: "cascade"
      }),
    createdAt: integer("createdAt").notNull(),
    playId: text("playId")
      .notNull()
      .references(() => Play.id, { onDelete: "cascade", onUpdate: "cascade" })
  },
  (table) => [
    index("choiceIdIndex").on(table.choiceId),
    index("playIdIndex").on(table.playId)
  ]
);

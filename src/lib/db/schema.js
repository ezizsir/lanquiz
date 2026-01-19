import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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

export const Crop = sqliteTable("Crop", {
  imageId: text("imageId").primaryKey(),
  originX: integer("originX").notNull(),
  originY: integer("originY").notNull(),
  targetX: integer("targetX").notNull(),
  targetY: integer("targetY").notNull()
});

export const Quiz = sqliteTable("Quiz", {
  coverId: text("coverId"),
  createdAt: integer("createdAt").notNull(),
  creatorUsername: text("creatorUsername").notNull(),
  description: text("description").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  slug: text("slug").notNull(),
  themeId: text("themeId"),
  title: text("title").notNull()
});

export const Question = sqliteTable("Question", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  imageId: text("imageId"),
  priority: integer("priority").notNull(),
  question: text("question").notNull(),
  quizId: text("quizId").notNull(),
  time: integer("time").notNull() // milliseconds
});

export const Choice = sqliteTable("Choice", {
  answer: text("answer").notNull(),
  correct: integer("correct").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  priority: integer("priority").notNull(),
  questionId: text("questionId").notNull()
});

export const Host = sqliteTable("Host", {
  createdAt: integer("createdAt").notNull(),
  pin: integer("pin")
    .primaryKey()
    .$defaultFn(() => Math.floor(Math.random() * 1e7)),
  quizId: text("quizId").notNull()
});

export const Play = sqliteTable("Play", {
  createdAt: integer("createdAt").notNull(),
  hostPin: integer("hostPin").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull()
});

export const Ask = sqliteTable("Ask", {
  createdAt: integer("createdAt").notNull(),
  hostPin: integer("hostPin").notNull(),
  questionId: text("questionId").notNull()
});

export const Pick = sqliteTable("Pick", {
  choiceId: text("choiceId").notNull(),
  createdAt: integer("createdAt").notNull(),
  playId: text("playId").notNull()
});

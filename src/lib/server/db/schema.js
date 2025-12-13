import { relations } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const UserTable = sqliteTable("User", {
  createdAt: integer("createdAt").notNull(),
  emoji: text("emoji"),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  nick: text("nick"),
});

export const UserRelations = relations(UserTable, ({ many }) => ({
  Play: many(PlayTable),
}));

export const ImageTable = sqliteTable("Image", {
  alt: text("alt").notNull(),
  createdAt: integer("createdAt").notNull(),
  height: integer("height").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  width: integer("width").notNull(),
});

export const ImageRelations = relations(ImageTable, ({ many, one }) => ({
  Content: one(ContentTable),
  cover: many(QuizTable, { relationName: "cover" }),
  Crop: one(CropTable),
  Question: many(QuestionTable),
  theme: many(QuizTable, { relationName: "theme" }),
}));

export const CropTable = sqliteTable("Crop", {
  imageId: text("imageId").primaryKey(),
  originX: integer("originX").notNull(),
  originY: integer("originY").notNull(),
  targetX: integer("targetX").notNull(),
  targetY: integer("targetY").notNull(),
});

export const CropRelations = relations(CropTable, ({ one }) => ({
  Image: one(ImageTable, {
    fields: [CropTable.imageId],
    references: [ImageTable.id],
  }),
}));

export const ContentTable = sqliteTable("Content", {
  base64: text("base64").notNull(),
  imageId: text("imageId").primaryKey(),
});

export const ContentRelations = relations(ContentTable, ({ one }) => ({
  Image: one(ImageTable, {
    fields: [ContentTable.imageId],
    references: [ImageTable.id],
  }),
}));

export const QuizTable = sqliteTable("Quiz", {
  coverId: text("coverId"),
  createdAt: integer("createdAt").notNull(),
  creatorUsername: text("creatorUsername").notNull(),
  description: text("description").notNull(),
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  themeId: text("themeId"),
  title: text("title").notNull(),
});

export const QuizRelations = relations(QuizTable, ({ many, one }) => ({
  cover: one(ImageTable, {
    fields: [QuizTable.coverId],
    references: [ImageTable.id],
    relationName: "cover",
  }),
  Host: many(HostTable),
  Play: many(PlayTable),
  Question: many(QuestionTable),
  theme: one(ImageTable, {
    fields: [QuizTable.themeId],
    references: [ImageTable.id],
    relationName: "theme",
  }),
}));

export const QuestionTable = sqliteTable("Question", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  imageId: text("imageId"),
  priority: integer("priority").notNull(),
  question: text("question").notNull(),
  quizId: text("quizId").notNull(),
  time: integer("time").notNull(), // milliseconds
});

export const QuestionRelations = relations(QuestionTable, ({ many, one }) => ({
  Ask: many(AskTable),
  Choice: many(ChoiceTable),
  Image: one(ImageTable, {
    fields: [QuestionTable.imageId],
    references: [ImageTable.id],
  }),
  Quiz: one(QuizTable, {
    fields: [QuestionTable.quizId],
    references: [QuizTable.id],
  }),
}));

export const ChoiceTable = sqliteTable("Choice", {
  answer: text("answer").notNull(),
  correct: integer("correct").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  priority: integer("priority").notNull(),
  questionId: text("questionId").notNull(),
});

export const ChoiceRelations = relations(ChoiceTable, ({ many, one }) => ({
  Pick: many(PickTable),
  Question: one(QuestionTable, {
    fields: [ChoiceTable.questionId],
    references: [QuestionTable.id],
  }),
}));

export const HostTable = sqliteTable("Host", {
  createdAt: integer("createdAt").notNull(),
  pin: integer("pin")
    .primaryKey()
    .$defaultFn(() => Math.floor(Math.random() * 1e7)),
  quizId: text("quizId").notNull(),
});

export const HostRelations = relations(HostTable, ({ many, one }) => ({
  Ask: many(AskTable),
  Play: many(PlayTable),
  Quiz: one(QuizTable, {
    fields: [HostTable.quizId],
    references: [QuizTable.id],
  }),
}));

export const PlayTable = sqliteTable("Play", {
  createdAt: integer("createdAt").notNull(),
  hostPin: integer("hostPin").notNull(),
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").notNull(),
});

export const PlayRelations = relations(PlayTable, ({ many, one }) => ({
  Host: one(HostTable, {
    fields: [PlayTable.hostPin],
    references: [HostTable.pin],
  }),
  Pick: many(PickTable),
  User: one(UserTable, {
    fields: [PlayTable.userId],
    references: [UserTable.id],
  }),
}));

export const AskTable = sqliteTable("Ask", {
  createdAt: integer("createdAt").notNull(),
  hostPin: integer("hostPin").notNull(),
  questionId: text("questionId").notNull(),
});

export const AskRelations = relations(AskTable, ({ one }) => ({
  Host: one(HostTable, {
    fields: [AskTable.hostPin],
    references: [HostTable.pin],
  }),
  Question: one(QuestionTable, {
    fields: [AskTable.questionId],
    references: [QuestionTable.id],
  }),
}));

export const PickTable = sqliteTable("Pick", {
  choiceId: text("choiceId").notNull(),
  createdAt: integer("createdAt").notNull(),
  playId: text("playId").notNull(),
});

export const PickRelations = relations(PickTable, ({ one }) => ({
  Choice: one(ChoiceTable, {
    fields: [PickTable.choiceId],
    references: [ChoiceTable.id],
  }),
  Play: one(PlayTable, {
    fields: [PickTable.playId],
    references: [PlayTable.id],
  }),
}));

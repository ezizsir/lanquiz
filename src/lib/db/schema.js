import { primary, references } from "evikit/db";
import { integer, number, object, optional, pipe, string } from "valibot";

export const User = object({
  createdAt: pipe(number(), integer()),
  emoji: optional(string()),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  name: optional(string()),
  nick: optional(string())
});

export const Image = object({
  alt: string(),
  createdAt: pipe(number(), integer()),
  height: pipe(number(), integer()),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  storageId: string(),
  width: pipe(number(), integer())
});

export const Crop = object({
  imageId: pipe(
    optional(string(), () => crypto.randomUUID()),
    references(Image, "id"),
    primary()
  ),
  originX: pipe(number(), integer()),
  originY: pipe(number(), integer()),
  targetX: pipe(number(), integer()),
  targetY: pipe(number(), integer())
});

export const Quiz = object({
  coverId: pipe(optional(string()), references(Image, "id")),
  createdAt: number(),
  creatorUsername: string(),
  description: string(),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  slug: string(),
  themeId: pipe(optional(string()), references(Image, "id")),
  title: string()
});

export const Question = object({
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  imageId: pipe(optional(string()), references(Image, "id")),
  priority: pipe(number(), integer()),
  question: string(),
  quizId: pipe(string(), references(Quiz, "id")),
  time: pipe(number(), integer())
});

export const Choice = object({
  answer: string(),
  correct: pipe(number(), integer()),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  priority: pipe(number(), integer()),
  questionId: pipe(string(), references(Question, "id"))
});

export const Host = object({
  createdAt: pipe(number(), integer()),
  pin: pipe(
    optional(number(), () => Math.floor(Math.random() * 1e7)),
    integer(),
    primary()
  ),
  quizId: pipe(string(), references(Quiz, "id"))
});

export const Play = object({
  createdAt: pipe(number(), integer()),
  hostPin: pipe(number(), integer(), references(Host, "pin")),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  userId: pipe(string(), references(User, "id"))
});

export const Ask = object({
  createdAt: pipe(number(), integer()),
  hostPin: pipe(number(), integer(), references(Host, "pin")),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  questionId: pipe(string(), references(Question, "id")),
  revealedAt: optional(number())
});

export const Pick = object({
  choiceId: pipe(string(), references(Choice, "id")),
  createdAt: pipe(number(), integer()),
  id: pipe(
    optional(string(), () => crypto.randomUUID()),
    primary()
  ),
  playId: pipe(string(), references(Play, "id"))
});

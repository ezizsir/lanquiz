import { defineRelations } from "drizzle-orm";

import * as schema from "./schema.js";

export const relations = defineRelations(schema, (r) => ({
  Ask: {
    Host: r.one.Host({ from: r.Ask.hostPin, to: r.Host.pin }),
    Question: r.one.Question({ from: r.Ask.questionId, to: r.Question.id })
  },

  Choice: {
    Pick: r.many.Pick(),
    Question: r.one.Question({ from: r.Choice.questionId, to: r.Question.id })
  },

  Crop: { Image: r.one.Image({ from: r.Crop.imageId, to: r.Image.id }) },

  Host: {
    Ask: r.many.Ask(),
    Play: r.many.Play(),
    Quiz: r.one.Quiz({ from: r.Host.quizId, to: r.Quiz.id })
  },

  Image: {
    cover: r.many.Quiz({ alias: "cover" }),
    Crop: r.one.Crop(),
    Question: r.many.Question(),
    theme: r.many.Quiz({ alias: "theme" })
  },

  Pick: {
    Choice: r.one.Choice({ from: r.Pick.choiceId, to: r.Choice.id }),
    Play: r.one.Play({ from: r.Pick.playId, to: r.Play.id })
  },

  Play: {
    Host: r.one.Host({ from: r.Play.hostPin, to: r.Host.pin }),
    Pick: r.many.Pick(),
    User: r.one.User({ from: r.Play.userId, to: r.User.id })
  },

  Question: {
    Ask: r.many.Ask(),
    Choice: r.many.Choice(),
    Image: r.one.Image({ from: r.Question.imageId, to: r.Image.id }),
    Quiz: r.one.Quiz({ from: r.Question.quizId, to: r.Quiz.id })
  },

  Quiz: {
    cover: r.one.Image({
      alias: "cover",
      from: r.Quiz.coverId,
      to: r.Image.id
    }),
    Host: r.many.Host(),
    Question: r.many.Question(),
    theme: r.one.Image({ alias: "theme", from: r.Quiz.themeId, to: r.Image.id })
  },

  User: { Play: r.many.Play() }
}));

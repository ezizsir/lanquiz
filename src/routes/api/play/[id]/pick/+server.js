import { ok } from "node:assert/strict";
import { string } from "valibot";

import { db, dbSelect } from "../../../../../lib/db/index.js";
import { PickTable } from "../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../lib/evikit/server.js";
import { PlayIdPickPostInput } from "./types.js";

export const PlayIdPickServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: PlayIdPickPostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const { choiceId, lang } = input;
    const intl = await getIntl([lang]);
    const { now, Quiz } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ Play }) => Play.some(({ id }) => id == input.id))
    );
    if (!quiz) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 400);
    }
    const host = quiz.Host.find(({ Play }) =>
      Play.some(({ id }) => id == input.id)
    );
    ok(host);
    const play = host.Play.find(({ id }) => id == input.id);
    ok(play);
    const question = host.question;
    if (!question) {
      return Server.text(intl.formatMessage({ id: "No active question" }), 400);
    }
    if (!question.Choice.some(({ id }) => id == choiceId)) {
      return Server.text(intl.formatMessage({ id: "Answer not found" }), 400);
    }
    if (question.expired) {
      return Server.text(intl.formatMessage({ id: "No time left" }), 400);
    }
    if (
      question.Choice.some(({ id }) =>
        play.Pick.some(({ choiceId }) => choiceId == id)
      )
    ) {
      return Server.text(intl.formatMessage({ id: "Already picked" }), 400);
    }
    await db
      .insert(PickTable)
      .values({ choiceId, createdAt: now, playId: input.id });
    return Server.redirect(`/play/${encodeURIComponent(play.id)}`, 302);
  })
};

import { ok } from "node:assert/strict";

import { dbSelect } from "../../../../lib/db/index.js";
import { getIntl } from "../../../../lib/evikit/intl.js";
import { endpoint, json, text } from "../../../../lib/evikit/server.js";
import { PlayIdGet } from "./types.js";

export const PlayIdServer = {
  get: endpoint(PlayIdGet, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz, User } = await dbSelect();
    const quiz = Quiz.find(({ Host }) =>
      Host.some(({ Play }) => Play.some(({ id }) => id == input.id))
    );
    if (!quiz) {
      return text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const host = quiz.Host.find(({ Play }) =>
      Play.some(({ id }) => id == input.id)
    );
    ok(host);
    const unasked = quiz.Question.filter(
      ({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
    );
    const play = host.Play.find(({ id }) => id == input.id);
    ok(play);
    const user = User.find(({ id }) => id == play.userId);
    ok(user);
    return json({ host, quiz, unasked, user });
  })
};

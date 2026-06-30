import { endpoint, json } from "evikit/server";

import { dbSelect } from "../../lib/db/index.js";
import { HomeGet } from "./types.js";

export const HomeServer = {
  get: endpoint(HomeGet, async ({ input: { playId } }) => {
    const { now, Quiz } = dbSelect();
    const play = Quiz.flatMap(({ Host, title }) =>
      Host.flatMap(({ Play }) =>
        Play.flatMap((play) =>
          play.id == playId && play.createdAt >= now - 60 * 60e3
            ? { id: play.id, title }
            : undefined
        )
      )
    )
      .filter(Boolean)
      .at(0);
    return json({ play, Quiz });
  })
};

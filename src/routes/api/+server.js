import { dbSelect } from "../../lib/db/index.js";
import { Server } from "../../lib/evikit/server.js";
import { HomeGetInput, HomeGetOutput } from "./types.js";

export const HomeServer = {
  get: Server.endpoint({
    input: { schema: HomeGetInput },
    outputs: [{ schema: HomeGetOutput, status: 200 }]
  }).handler(async ({ input: { playId } }) => {
    const { now, Quiz } = await dbSelect();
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
    return Server.json({ play, Quiz });
  })
};

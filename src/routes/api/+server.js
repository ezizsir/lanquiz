import { Endpoint } from "../../lib/evikit/endpoint.js";
import { dbSelect } from "../../lib/server/db/index.js";
import { apiHomeGetInput, apiHomeGetOutput } from "./$types.js";

export const apiHomeServer = {
  get: Endpoint.build({
    input: { schema: apiHomeGetInput },
    outputs: [{ schema: apiHomeGetOutput, status: 200 }]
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
    return Endpoint.json({ play, Quiz });
  })
};

import { dbContent, dbSelect } from "../../lib/server/db/index.js";
import { Endpoint } from "../../lib/server/endpoint.js";
import { apiHomeGetInput, apiHomeGetOutput } from "./$types.js";

export const apiHomeServer = {
  get: Endpoint.build({
    input: { schema: apiHomeGetInput },
    outputs: [{ schema: apiHomeGetOutput, status: 200 }]
  }).handler(async ({ input: { playId } }) => {
    const { now, Quiz } = await dbSelect();
    const { Content } = await dbContent({
      imageIds: Quiz.flatMap(({ cover, theme }) => [cover?.id, theme?.id])
    });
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
    return Endpoint.json({ Content, play, Quiz });
  })
};

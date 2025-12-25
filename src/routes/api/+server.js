import { dbContent, dbSelect } from "../../lib/server/db/index.js";
import { Endpoint } from "../../lib/server/endpoint.js";
import { apiHomeGetInput, apiHomeGetOutput } from "./$types.js";

export const apiHomeServer = {
  get: Endpoint.build({
    input: { schema: apiHomeGetInput },
    outputs: [{ schema: apiHomeGetOutput, status: 200 }]
  }).handler(async () => {
    const { Quiz } = await dbSelect();
    const { Content } = await dbContent({
      imageIds: Quiz.flatMap(({ cover, theme }) => [cover?.id, theme?.id])
    });
    return Endpoint.json({ Content, Quiz });
  })
};

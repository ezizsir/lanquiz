import { dbContent, dbSelect } from "../../lib/server/db/index.js";
import { Endpoint } from "../../lib/server/endpoint.js";
import { apiHomeGetInput, apiHomeGetOutput } from "./$types.js";

export const apiHomeServer = {
  get: Endpoint.build({
    handler: async () => {
      const { Quiz } = await dbSelect();
      const { Content } = await dbContent({
        imageIds: Quiz.flatMap(({ cover, theme }) => [cover?.id, theme?.id])
      });
      return { Content, Quiz };
    },
    input: apiHomeGetInput,
    output: apiHomeGetOutput
  })
};

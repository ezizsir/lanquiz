import { dbSelect } from "../../lib/server/db/index.js";
import { Endpoint } from "../../lib/server/endpoint.js";
import { apiGetInput, apiGetOutput } from "./$types.js";

export const apiServer = {
  get: Endpoint.build({
    handler: async () => {
      const { Quiz } = await dbSelect();
      return { Quiz };
    },
    input: apiGetInput,
    output: apiGetOutput,
  }),
};

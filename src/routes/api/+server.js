import { dbSelect } from "../../lib/server/db/index.js";
import { Endpoint } from "../../lib/server/endpoint.js";
import { apiGetOutput } from "./$types.js";

export const apiServer = {
  get: Endpoint.build({
    handler: async () => {
      const { Quiz } = await dbSelect();
      return { Quiz };
    },
    output: apiGetOutput,
  }),
};

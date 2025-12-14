import { dbSelect } from "../../../lib/server/db/index.js";
import { Endpoint } from "../../../lib/server/endpoint.js";
import {
  apiAllHostsServerGetInput,
  apiAllHostsServerGetOutput,
} from "./$types.js";

export const apiAllHostsServer = {
  get: Endpoint.build({
    handler: async () => {
      const { Quiz } = await dbSelect();
      return { Host: Quiz.flatMap(({ Host }) => Host) };
    },
    input: apiAllHostsServerGetInput,
    output: apiAllHostsServerGetOutput,
  }),
};

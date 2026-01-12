import { Endpoint } from "../../../lib/evikit/endpoint.js";
import { dbSelect } from "../../../lib/server/db/index.js";
import {
  apiAllHostsServerGetInput,
  apiAllHostsServerGetOutput
} from "./$types.js";

export const apiAllHostsServer = {
  get: Endpoint.build({
    input: { schema: apiAllHostsServerGetInput },
    outputs: [{ schema: apiAllHostsServerGetOutput, status: 200 }]
  }).handler(async () => {
    const { Quiz } = await dbSelect();
    return Endpoint.json({ Host: Quiz.flatMap(({ Host }) => Host) });
  })
};

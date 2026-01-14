import { dbSelect } from "../../../lib/db/index.js";
import { Server } from "../../../lib/evikit/server.js";
import { AllHostsServerGetInput, AllHostsServerGetOutput } from "./types.js";

export const AllHostsServer = {
  get: Server.endpoint({
    input: { schema: AllHostsServerGetInput },
    outputs: [{ schema: AllHostsServerGetOutput, status: 200 }]
  }).handler(async () => {
    const { Quiz } = await dbSelect();
    return Server.json({ Host: Quiz.flatMap(({ Host }) => Host) });
  })
};

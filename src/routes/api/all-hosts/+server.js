import { dbSelect } from "../../../lib/db/index.js";
import { Server } from "../../../lib/evikit/server.js";
import { AllHostsGet } from "./types.js";

export const AllHostsServer = {
  get: Server.endpoint(AllHostsGet, async () => {
    const { Quiz } = await dbSelect();
    return Server.json({ Host: Quiz.flatMap(({ Host }) => Host) });
  })
};

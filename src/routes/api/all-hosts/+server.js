import { dbSelect } from "../../../lib/db/index.js";
import { endpoint, json } from "../../../lib/evikit/server.js";
import { AllHostsGet } from "./types.js";

export const AllHostsServer = {
  get: endpoint(AllHostsGet, async () => {
    const { Quiz } = await dbSelect();
    return json({ Host: Quiz.flatMap(({ Host }) => Host) });
  })
};

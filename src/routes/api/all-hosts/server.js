import { endpoint, json } from "evikit/server";

import { dbSelect } from "../../../lib/db/index.js";
import { AllHostsGet } from "./types.js";

export const AllHostsServer = {
  get: endpoint(AllHostsGet, async () => {
    const { Quiz } = dbSelect();
    return json({ Host: Quiz.flatMap(({ Host }) => Host) });
  })
};

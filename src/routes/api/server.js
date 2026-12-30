import { endpoint, json } from "evikit/server";

import { homeResponse } from "../../lib/db/index.js";
import { HomeGet } from "./types.js";

export const HomeServer = {
  get: endpoint(HomeGet, async ({ input: { playId } }) =>
    json(homeResponse(playId))
  )
};

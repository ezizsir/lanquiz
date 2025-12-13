import { array, object } from "zod";

import { dbSelectHost } from "../../../lib/server/db/$types.js";

export const apiAllHostsServerGetOutput = object({ Host: array(dbSelectHost) });

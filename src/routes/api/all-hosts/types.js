import { array, object, string } from "valibot";

import { dbSelectHost } from "../../../lib/db/types.js";

export const AllHostsServerGetInput = object({ lang: string() });

export const AllHostsServerGetOutput = object({ Host: array(dbSelectHost) });

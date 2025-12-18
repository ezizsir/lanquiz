import { array, object, string } from "valibot";

import { dbSelectHost } from "../../../lib/server/db/$types.js";

export const apiAllHostsServerGetInput = object({ lang: string() });

export const apiAllHostsServerGetOutput = object({ Host: array(dbSelectHost) });

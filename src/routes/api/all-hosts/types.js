import { array, object, string } from "valibot";

import { dbSelectHost } from "../../../lib/db/types.js";

export const AllHostsGet = {
  input: object({ lang: string() }),
  outputs: { 200: object({ Host: array(dbSelectHost) }) }
};

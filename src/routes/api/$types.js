import { array, object } from "zod";

import { dbSelectQuiz } from "../../lib/server/db/$types.js";

export const apiGetOutput = object({ Quiz: array(dbSelectQuiz) });

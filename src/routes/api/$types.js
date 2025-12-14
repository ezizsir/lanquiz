import { array, object, string } from "zod";

import { dbSelectQuiz } from "../../lib/server/db/$types.js";

export const apiGetInput = object({ lang: string() });

export const apiGetOutput = object({ Quiz: array(dbSelectQuiz) });

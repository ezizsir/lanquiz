import { eq } from "drizzle-orm";
import { string } from "valibot";

import { Endpoint } from "../../../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../../../../lib/server/db/index.js";
import { QuizTable } from "../../../../../../lib/server/db/schema.js";
import { apiDetailsSlugIdDeleteInput } from "./$types.js";

export const apiDetailsSlugIdDeleteServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiDetailsSlugIdDeleteInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { Quiz } = await dbSelect();

    const quiz = Quiz.find((quiz) => quiz.id == input.id);
    if (!quiz) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }

    await db.delete(QuizTable).where(eq(QuizTable.id, quiz.id));

    return Endpoint.redirect("/", 302);
  })
};

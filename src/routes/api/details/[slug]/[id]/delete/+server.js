import { eq } from "drizzle-orm";
import { string } from "valibot";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import { QuizTable } from "../../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdDeleteInput } from "./types.js";

export const DetailsSlugIdDeleteServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: DetailsSlugIdDeleteInput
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
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }

    await db.delete(QuizTable).where(eq(QuizTable.id, quiz.id));

    return Server.redirect("/", 302);
  })
};

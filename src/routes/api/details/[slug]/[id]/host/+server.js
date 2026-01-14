import { string } from "valibot";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import { HostTable } from "../../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdGetInput } from "../types.js";

export const DetailsSlugIdHostServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: DetailsSlugIdGetInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { now, Quiz } = await dbSelect();
    if (!Quiz.some(({ id }) => id == input.id)) {
      return Server.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const [{ pin }] = await db
      .insert(HostTable)
      .values({ createdAt: now, quizId: input.id })
      .returning();
    return Server.redirect(`/host/${encodeURIComponent(pin)}`, 302);
  })
};

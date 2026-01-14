import { db, dbSelect } from "../../../../../../lib/db/index.js";
import { HostTable } from "../../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import { Server } from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdHostPost } from "./types.js";

export const DetailsSlugIdHostServer = {
  post: Server.endpoint(DetailsSlugIdHostPost, async ({ input }) => {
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

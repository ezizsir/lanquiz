import { ok } from "node:assert/strict";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import { HostTable } from "../../../../../../lib/db/schema.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import {
  endpoint,
  redirect,
  text
} from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdHostPost } from "./types.js";

export const DetailsSlugIdHostServer = {
  post: endpoint(DetailsSlugIdHostPost, async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { now, Quiz } = await dbSelect();
    if (!Quiz.some(({ id }) => id == input.id)) {
      return text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const [host] = await db
      .insert(HostTable)
      .values({ createdAt: now, quizId: input.id })
      .returning();
    ok(host);
    return redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

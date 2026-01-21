import { ok } from "node:assert/strict";

import { db, dbSelect } from "../../../../../../lib/db/index.js";
import * as schema from "../../../../../../lib/db/schema.js";
import { getI18n } from "../../../../../../lib/evikit/i18n.js";
import {
  endpoint,
  redirect,
  text
} from "../../../../../../lib/evikit/server.js";
import { DetailsSlugIdHostPost } from "./types.js";

export const DetailsSlugIdHostServer = {
  post: endpoint(DetailsSlugIdHostPost, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const { now, Quiz } = await dbSelect();
    if (!Quiz.some(({ id }) => id == input.id)) {
      return text(i18n.gettext("Quiz not found"), 404);
    }
    const [host] = await db
      .insert(schema.Host)
      .values({ createdAt: now, quizId: input.id })
      .returning();
    ok(host);
    return redirect(`/host/${encodeURIComponent(host.pin)}`, 302);
  })
};

import { string } from "valibot";

import { apiDetailsSlugIdGetInput } from "../$types.js";
import { Endpoint } from "../../../../../../lib/evikit/endpoint.js";
import { getIntl } from "../../../../../../lib/evikit/intl.js";
import { db, dbSelect } from "../../../../../../lib/server/db/index.js";
import { HostTable } from "../../../../../../lib/server/db/schema.js";

export const apiDetailsSlugIdHostServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiDetailsSlugIdGetInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 404 }
    ]
  }).handler(async ({ input }) => {
    const intl = await getIntl([input.lang]);
    const { now, Quiz } = await dbSelect();
    if (!Quiz.some(({ id }) => id == input.id)) {
      return Endpoint.text(intl.formatMessage({ id: "Quiz not found" }), 404);
    }
    const [{ pin }] = await db
      .insert(HostTable)
      .values({ createdAt: now, quizId: input.id })
      .returning();
    return Endpoint.redirect(`/host/${encodeURIComponent(pin)}`, 302);
  })
};

import Slug from "slug";
import { string } from "valibot";

import { Endpoint } from "../../../lib/evikit/endpoint.js";
import { db } from "../../../lib/server/db/index.js";
import { QuizTable } from "../../../lib/server/db/schema.js";
import { apiCreatePostInput } from "./$types.js";

export const apiCreateServer = {
  post: Endpoint.build({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: apiCreatePostInput
    },
    outputs: [
      { schema: string(), status: 302 },
      { schema: string(), status: 400 }
    ]
  }).handler(async ({ input }) => {
    const slug = Slug(input.title, { locale: input.lang, lower: true });
    const [{ id }] = await db
      .insert(QuizTable)
      .values({
        createdAt: Date.now(),
        creatorUsername: `@${encodeURIComponent(input.creatorUsername)}@localhost`,
        description: input.description,
        slug,
        title: input.title
      })
      .returning();
    return Endpoint.redirect(
      `/details/${encodeURIComponent(slug)}/${encodeURIComponent(id)}`,
      302
    );
  })
};

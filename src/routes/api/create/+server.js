import Slug from "slug";
import { string } from "valibot";

import { db } from "../../../lib/db/index.js";
import { QuizTable } from "../../../lib/db/schema.js";
import { Server } from "../../../lib/evikit/server.js";
import { CreatePostInput } from "./types.js";

export const CreateServer = {
  post: Server.endpoint({
    input: {
      accept: "application/x-www-form-urlencoded",
      schema: CreatePostInput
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
    return Server.redirect(
      `/details/${encodeURIComponent(slug)}/${encodeURIComponent(id)}`,
      302
    );
  })
};

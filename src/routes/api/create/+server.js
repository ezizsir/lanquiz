import { ok } from "node:assert/strict";
import Slug from "slug";

import { db } from "../../../lib/db/index.js";
import { QuizTable } from "../../../lib/db/schema.js";
import { endpoint, redirect } from "../../../lib/evikit/server.js";
import { CreatePost } from "./types.js";

export const CreateServer = {
  post: endpoint(CreatePost, async ({ input }) => {
    const slug = Slug(input.title, { locale: input.lang, lower: true });
    const [quiz] = await db
      .insert(QuizTable)
      .values({
        createdAt: Date.now(),
        creatorUsername: `@${encodeURIComponent(input.creatorUsername)}@localhost`,
        description: input.description,
        slug,
        title: input.title
      })
      .returning();
    ok(quiz);
    return redirect(
      `/details/${encodeURIComponent(slug)}/${encodeURIComponent(quiz.id)}`,
      302
    );
  })
};

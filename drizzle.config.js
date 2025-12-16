import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dbCredentials: { url: "data/local.db" },
  dialect: "sqlite",
  schema: "./src/lib/server/db/schema.js",
  strict: true,
  verbose: true
});

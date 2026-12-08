// Tells drizzle-kit where the schema and the migrations are (Lecture 11, Appendix 1).
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "turso",
  schema: "./src/db/schema.js",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL || "file:local.db" },
});

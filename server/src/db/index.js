// Open the database once and share `db` with the whole app (Lecture 11, slide 19).
// Locally DATABASE_URL is a file (file:local.db). Online it is a Turso database (libsql://...).
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

const client = createClient({
  url: process.env.DATABASE_URL || "file:local.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client);

// Open the database once and share `db` with the whole app (Lecture 11, slide 19).
// Locally DATABASE_URL is your own MySQL server. Online it is a hosted MySQL-compatible database.
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Add it to .env (locally) or to the Render environment.");
  process.exit(1);
}

const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  // Hosted databases need an encrypted connection: set DATABASE_SSL=true there.
  ssl: process.env.DATABASE_SSL === "true" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
});

export const db = drizzle(pool);

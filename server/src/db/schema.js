// Job 1 of the ORM (Lecture 11): the tables, described once, as code.
import { mysqlTable, int, varchar, bigint } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int().autoincrement().primaryKey(),
  name: varchar({ length: 100 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 100 }).notNull(), // never the password itself (Lecture 12)
});

export const rooms = mysqlTable("rooms", {
  id: int().autoincrement().primaryKey(),
  name: varchar({ length: 100 }).notNull(),
  description: varchar({ length: 500 }).notNull(),
  price: int().notNull(),                        // FCFA per night
  image: varchar({ length: 255 }).notNull(),
});

export const bookings = mysqlTable("bookings", {
  id: int().autoincrement().primaryKey(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roomId: int("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  checkIn: varchar("check_in", { length: 10 }).notNull(),   // "2026-12-20"
  checkOut: varchar("check_out", { length: 10 }).notNull(),
  guests: int().notNull(),
});

// Refresh tokens are stored on the server so logout really logs out (Lecture 12, section 22).
export const refreshTokens = mysqlTable("refresh_tokens", {
  token: varchar({ length: 64 }).primaryKey(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(), // milliseconds since 1970
});

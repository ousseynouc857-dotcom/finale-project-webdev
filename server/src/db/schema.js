// Job 1 of the ORM (Lecture 11): the tables, described once, as code.
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(), // never the password itself (Lecture 12)
  role: text().notNull().default("guest"),       // "guest" or "admin"
});

export const rooms = sqliteTable("rooms", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  description: text().notNull(),
  price: integer().notNull(),                    // FCFA per night
  image: text().notNull().default("shared-room.jpg"),
});

export const bookings = sqliteTable("bookings", {
  id: integer().primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roomId: integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  checkIn: text("check_in").notNull(),           // "2026-12-20"
  checkOut: text("check_out").notNull(),
  guests: integer().notNull(),
  status: text().notNull().default("pending"),   // "pending", "confirmed" or "cancelled"
});

// Refresh tokens are stored on the server so logout really logs out (Lecture 12, section 22).
export const refreshTokens = sqliteTable("refresh_tokens", {
  token: text().primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),    // milliseconds since 1970
});

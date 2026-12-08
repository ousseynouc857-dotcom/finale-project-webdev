// The order of this file is the order of a request's journey (Lecture 10, section 24).
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "./db/index.js";
import { seed } from "./db/seed.js";
import { sendError } from "./utils.js";
import { authRouter } from "./routes/auth.js";
import { roomsRouter } from "./routes/rooms.js";
import { bookingsRouter } from "./routes/bookings.js";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add it to .env (locally) or to the Render environment.");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Middleware for every request
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173", // an exact origin, never "*"
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// 2. Routes
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/bookings", bookingsRouter);

// 3. No route matched → 404
app.use((req, res) => sendError(res, 404, "NOT_FOUND", `No endpoint ${req.method} ${req.path}.`));

// 4. Errors (Express 5 also sends here the errors thrown inside async routes)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.parse.failed") {
    return sendError(res, 400, "INVALID_JSON", "The request body is not valid JSON.");
  }
  console.error(err);
  return sendError(res, 500, "INTERNAL_ERROR", "Something went wrong on the server.");
});

// Create/update the tables from the migration files, add the starting data, then listen.
await migrate(db, { migrationsFolder: "drizzle" });
await seed();
app.listen(PORT, () => console.log(`OC19 LOUNGE API listening at http://localhost:${PORT}`));

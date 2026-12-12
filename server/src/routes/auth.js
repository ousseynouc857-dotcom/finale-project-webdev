// Authentication (who are you?) — Lecture 12.
import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users, refreshTokens } from "../db/schema.js";
import { sendError } from "../utils.js";

const JWT_SECRET = process.env.JWT_SECRET;
const REFRESH_MS = 1000 * 60 * 60 * 24 * 7; // the refresh token lives 7 days

export const authRouter = Router();

// Send only what the client needs: never passwordHash.
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

// Access token (JWT, 15 min) in the JSON body + refresh token (random, 7 days) in an httpOnly cookie.
async function issueTokens(res, user) {
  const accessToken = jwt.sign({ sub: String(user.id) }, JWT_SECRET, { expiresIn: "15m" });

  const refreshToken = crypto.randomBytes(32).toString("hex");
  await db.insert(refreshTokens).values({ token: refreshToken, userId: user.id, expiresAt: Date.now() + REFRESH_MS });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,                                  // page JavaScript cannot read it
    secure: process.env.NODE_ENV === "production",   // HTTPS only online
    sameSite: "strict",
    path: "/api/auth",                               // sent to the auth routes only
    maxAge: REFRESH_MS,
  });
  return accessToken;
}

// ---------- Middleware ----------

// Who are you? Reads "Authorization: Bearer <token>". Failure → 401.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get("Authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return sendError(res, 401, "UNAUTHENTICATED", "Please log in.");
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: Number(payload.sub) };
    next();
  } catch {
    return sendError(res, 401, "INVALID_TOKEN", "Token is invalid or expired.");
  }
}

// ---------- Routes ----------

// POST /api/auth/register → 201, 409, 422
authRouter.post("/register", async (req, res) => {
  const body = req.body ?? {};
  const errors = {};
  if (typeof body.name !== "string" || body.name.trim() === "" || body.name.trim().length > 100) errors.name = "Your name is required (100 characters max).";
  if (typeof body.email !== "string" || !body.email.includes("@") || body.email.trim().length > 255) errors.email = "A valid email is required.";
  if (typeof body.password !== "string" || body.password.length < 8) errors.password = "Password must have 8+ characters.";
  if (Object.keys(errors).length > 0) {
    return sendError(res, 422, "VALIDATION_ERROR", "Please correct the highlighted fields.", errors);
  }

  const email = body.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(body.password, 12);
  try {
    // MySQL has no RETURNING: $returningId() gives back the new id.
    const values = { name: body.name.trim(), email, passwordHash };
    const [{ id }] = await db.insert(users).values(values).$returningId();
    const user = { id, ...values };
    const token = await issueTokens(res, user);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    // The UNIQUE constraint refuses a second account with the same email (Lecture 11).
    // Drizzle wraps the database error, so the code is in err.cause.
    if (err.cause?.code === "ER_DUP_ENTRY") {
      return sendError(res, 409, "EMAIL_TAKEN", "This email is already registered.");
    }
    throw err;
  }
});

// POST /api/auth/login → 200, 401
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const [user] = await db.select().from(users).where(eq(users.email, String(email).trim().toLowerCase()));
  const ok = user && await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) {
    // Same message for "no such email" and "wrong password": hides which accounts exist.
    return sendError(res, 401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }
  const token = await issueTokens(res, user);
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/refresh → 200, 401. Each refresh token works once (rotation).
authRouter.post("/refresh", async (req, res) => {
  const oldToken = req.cookies.refreshToken;
  if (!oldToken) return sendError(res, 401, "INVALID_REFRESH", "Please log in again.");

  const [entry] = await db.select().from(refreshTokens).where(eq(refreshTokens.token, oldToken));
  // Only the request that really deletes the row may use it.
  const [deleted] = await db.delete(refreshTokens).where(eq(refreshTokens.token, oldToken));
  const [user] = entry && deleted.affectedRows === 1 ? await db.select().from(users).where(eq(users.id, entry.userId)) : [];
  if (!user || entry.expiresAt < Date.now()) {
    return sendError(res, 401, "INVALID_REFRESH", "Please log in again.");
  }
  const token = await issueTokens(res, user);
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/logout → 204. The refresh token is deleted on the server.
authRouter.post("/logout", async (req, res) => {
  if (req.cookies.refreshToken) {
    await db.delete(refreshTokens).where(eq(refreshTokens.token, req.cookies.refreshToken));
  }
  res.clearCookie("refreshToken", { path: "/api/auth" });
  res.status(204).end();
});

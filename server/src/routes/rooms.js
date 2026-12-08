// Rooms: anyone can read them.
import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { rooms } from "../db/schema.js";
import { sendError } from "../utils.js";

export const roomsRouter = Router();

// GET /api/rooms → 200
roomsRouter.get("/", async (req, res) => {
  res.json(await db.select().from(rooms));
});

// GET /api/rooms/:id → 200, 404
roomsRouter.get("/:id", async (req, res) => {
  const [room] = await db.select().from(rooms).where(eq(rooms.id, Number(req.params.id)));
  if (!room) return sendError(res, 404, "NOT_FOUND", `No room with id "${req.params.id}".`);
  res.json(room);
});

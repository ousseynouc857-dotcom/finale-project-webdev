// Rooms: anyone can read them, only admins can add or delete them.
import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { rooms } from "../db/schema.js";
import { sendError } from "../utils.js";
import { requireAuth, requireRole } from "./auth.js";

export const roomsRouter = Router();

const IMAGES = ["shared-room.jpg", "private-room.jpg", "hostel-lounge.jpg", "shared-space.jpg"];

function validateRoom(body) {
  const errors = {};
  if (typeof body.name !== "string" || body.name.trim() === "") errors.name = "A room name is required.";
  if (typeof body.description !== "string" || body.description.trim() === "") errors.description = "A description is required.";
  if (!Number.isInteger(body.price) || body.price < 1) errors.price = "Price must be a positive whole number.";
  if (body.image !== undefined && !IMAGES.includes(body.image)) errors.image = "Unknown image.";
  return errors;
}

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

// POST /api/rooms → 201, 401, 403, 422 (admins only)
roomsRouter.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const body = req.body ?? {};
  const errors = validateRoom(body);
  if (Object.keys(errors).length > 0) {
    return sendError(res, 422, "VALIDATION_ERROR", "Please correct the submitted room.", errors);
  }
  const [room] = await db.insert(rooms).values({
    name: body.name.trim(),
    description: body.description.trim(),
    price: body.price,
    image: body.image ?? "shared-room.jpg",
  }).returning();
  res.status(201).location(`/api/rooms/${room.id}`).json(room);
});

// DELETE /api/rooms/:id → 204, 401, 403, 404 (admins only)
roomsRouter.delete("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const deleted = await db.delete(rooms).where(eq(rooms.id, Number(req.params.id))).returning();
  if (deleted.length === 0) return sendError(res, 404, "NOT_FOUND", `No room with id "${req.params.id}".`);
  res.status(204).end();
});

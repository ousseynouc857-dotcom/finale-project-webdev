// Rooms: anyone can read them.
import { Router } from "express";
import { db } from "../db/index.js";
import { rooms } from "../db/schema.js";

export const roomsRouter = Router();

// GET /api/rooms → 200
roomsRouter.get("/", async (req, res) => {
  res.json(await db.select().from(rooms));
});

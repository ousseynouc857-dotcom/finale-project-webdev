// Bookings: a logged-in guest books a room and sees their own bookings.
// An admin sees every booking and confirms or cancels it.
import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { bookings, rooms, users } from "../db/schema.js";
import { sendError } from "../utils.js";
import { requireAuth, requireRole } from "./auth.js";

export const bookingsRouter = Router();

// Every booking route needs a logged-in user.
bookingsRouter.use(requireAuth);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function validateBooking(body) {
  const errors = {};
  const today = new Date().toISOString().slice(0, 10);
  if (!Number.isInteger(body.roomId)) errors.roomId = "Choose a room.";
  if (typeof body.checkIn !== "string" || !DATE.test(body.checkIn)) errors.checkIn = "Check-in date is required.";
  else if (body.checkIn < today) errors.checkIn = "Check-in cannot be in the past.";
  if (typeof body.checkOut !== "string" || !DATE.test(body.checkOut)) errors.checkOut = "Check-out date is required.";
  else if (body.checkOut <= body.checkIn) errors.checkOut = "Check-out must be after check-in.";
  if (!Number.isInteger(body.guests) || body.guests < 1 || body.guests > 4) errors.guests = "Guests must be between 1 and 4.";
  return errors;
}

// GET /api/bookings → 200. Admin: all bookings. Guest: only their own.
bookingsRouter.get("/", async (req, res) => {
  const query = db
    .select({
      id: bookings.id,
      checkIn: bookings.checkIn,
      checkOut: bookings.checkOut,
      guests: bookings.guests,
      status: bookings.status,
      roomName: rooms.name,
      guestName: users.name,
      guestEmail: users.email,
    })
    .from(bookings)
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .innerJoin(users, eq(bookings.userId, users.id));

  const result = req.user.role === "admin"
    ? await query
    : await query.where(eq(bookings.userId, req.user.id));
  res.json(result);
});

// POST /api/bookings → 201, 401, 404, 422
bookingsRouter.post("/", async (req, res) => {
  const body = req.body ?? {};
  const errors = validateBooking(body);
  if (Object.keys(errors).length > 0) {
    return sendError(res, 422, "VALIDATION_ERROR", "Please correct the highlighted fields.", errors);
  }
  const [room] = await db.select().from(rooms).where(eq(rooms.id, body.roomId));
  if (!room) return sendError(res, 404, "NOT_FOUND", "This room does not exist.");

  // The server decides userId and status: the client only sends what it may control.
  const [booking] = await db.insert(bookings).values({
    userId: req.user.id,
    roomId: room.id,
    checkIn: body.checkIn,
    checkOut: body.checkOut,
    guests: body.guests,
  }).returning();
  res.status(201).location(`/api/bookings/${booking.id}`).json(booking);
});

// PATCH /api/bookings/:id → 200, 403, 404, 422 (admins only: confirm or cancel)
bookingsRouter.patch("/:id", requireRole("admin"), async (req, res) => {
  const status = req.body?.status;
  if (!["pending", "confirmed", "cancelled"].includes(status)) {
    return sendError(res, 422, "VALIDATION_ERROR", "Status must be pending, confirmed or cancelled.");
  }
  const [updated] = await db.update(bookings).set({ status })
    .where(eq(bookings.id, Number(req.params.id))).returning();
  if (!updated) return sendError(res, 404, "NOT_FOUND", "No such booking.");
  res.json(updated);
});

// DELETE /api/bookings/:id → 204, 403, 404. The owner or an admin (ownership check, Lecture 12).
bookingsRouter.delete("/:id", async (req, res) => {
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, Number(req.params.id)));
  if (!booking) return sendError(res, 404, "NOT_FOUND", "No such booking.");

  const isOwner = booking.userId === req.user.id;
  if (!isOwner && req.user.role !== "admin") {
    return sendError(res, 403, "FORBIDDEN", "This is not your booking.");
  }
  await db.delete(bookings).where(eq(bookings.id, booking.id));
  res.status(204).end();
});

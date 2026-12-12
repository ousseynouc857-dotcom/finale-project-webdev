// Bookings: a logged-in user books a room, sees their own bookings and cancels them.
import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { bookings, rooms } from "../db/schema.js";
import { sendError } from "../utils.js";
import { requireAuth } from "./auth.js";

export const bookingsRouter = Router();

// Authentication: every booking route needs a logged-in user (401 otherwise).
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

// GET /api/bookings → 200. Only the bookings of the logged-in user.
bookingsRouter.get("/", async (req, res) => {
  const result = await db
    .select({
      id: bookings.id,
      checkIn: bookings.checkIn,
      checkOut: bookings.checkOut,
      guests: bookings.guests,
      roomName: rooms.name,
    })
    .from(bookings)
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .where(eq(bookings.userId, req.user.id));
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

  // The server decides userId: the client only sends what it may control.
  const values = {
    userId: req.user.id,
    roomId: room.id,
    checkIn: body.checkIn,
    checkOut: body.checkOut,
    guests: body.guests,
  };
  const [{ id }] = await db.insert(bookings).values(values).$returningId();
  const booking = { id, ...values };
  res.status(201).location(`/api/bookings/${booking.id}`).json(booking);
});

// DELETE /api/bookings/:id → 204, 401, 403, 404
// Authorization: you may only cancel YOUR OWN booking (ownership check, Lecture 12 section 28).
bookingsRouter.delete("/:id", async (req, res) => {
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, Number(req.params.id)));
  if (!booking) return sendError(res, 404, "NOT_FOUND", "No such booking.");

  if (booking.userId !== req.user.id) {
    return sendError(res, 403, "FORBIDDEN", "This is not your booking.");
  }
  await db.delete(bookings).where(eq(bookings.id, booking.id));
  res.status(204).end();
});

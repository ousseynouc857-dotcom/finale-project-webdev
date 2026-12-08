import { useEffect, useState } from "react";
import { apiFetch, readError } from "../api.js";

// Only shown to admins. The server checks the role again on every request:
// hiding a page in React protects nothing (Lecture 12, security checklist).
export default function Admin() {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      const [roomsRes, bookingsRes] = await Promise.all([apiFetch("/api/rooms"), apiFetch("/api/bookings")]);
      if (ignore) return;
      if (roomsRes.ok) setRooms(await roomsRes.json());
      if (bookingsRes.ok) setBookings(await bookingsRes.json());
      else setError((await readError(bookingsRes)).message);
    }
    load();
    return () => { ignore = true; };
  }, []);

  async function setStatus(id, status) {
    const res = await apiFetch(`/api/bookings/${id}`, { method: "PATCH", body: { status } });
    if (!res.ok) return setError((await readError(res)).message);
    setBookings((previous) => previous.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  async function deleteRoom(id) {
    if (!confirm("Delete this room and its bookings?")) return;
    const res = await apiFetch(`/api/rooms/${id}`, { method: "DELETE" });
    if (!res.ok) return setError((await readError(res)).message);
    setRooms((previous) => previous.filter((r) => r.id !== id));
  }

  return (
    <section className="section-shell">
      <p className="eyebrow">Admin</p>
      <h2>Bookings</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {bookings.length === 0 && <p>No bookings yet.</p>}
      <ul className="list">
        {bookings.map((b) => (
          <li key={b.id}>
            <div>
              <strong>{b.roomName}</strong> · {b.guestName} ({b.guestEmail}) · {b.checkIn} → {b.checkOut} · {b.guests} guest(s)
              <span className={`status ${b.status}`}>{b.status}</span>
            </div>
            <div className="row">
              <button className="link" onClick={() => setStatus(b.id, "confirmed")}>Confirm</button>
              <button className="link" onClick={() => setStatus(b.id, "cancelled")}>Cancel</button>
            </div>
          </li>
        ))}
      </ul>

      <h2>Rooms</h2>
      <ul className="list">
        {rooms.map((r) => (
          <li key={r.id}>
            <div><strong>{r.name}</strong> · {r.price.toLocaleString("fr-FR")} FCFA</div>
            <button className="link" onClick={() => deleteRoom(r.id)}>Delete</button>
          </li>
        ))}
      </ul>
      <AddRoomForm onAdd={(room) => setRooms((previous) => [...previous, room])} />
    </section>
  );
}

const EMPTY_ROOM = { name: "", description: "", price: "", image: "shared-room.jpg" };

function AddRoomForm({ onAdd }) {
  const [form, setForm] = useState(EMPTY_ROOM);
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    // Number(...): an input's value is always a string (Lecture 8, slide 20).
    const res = await apiFetch("/api/rooms", { method: "POST", body: { ...form, price: Number(form.price) } });
    if (!res.ok) return setErrors((await readError(res)).details);
    onAdd(await res.json());
    setForm(EMPTY_ROOM);
    setErrors({});
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h3>Add a room</h3>
      <label>Name <input name="name" value={form.name} onChange={handleChange} /></label>
      {errors.name && <small className="error">{errors.name}</small>}
      <label>Description <textarea name="description" value={form.description} onChange={handleChange} /></label>
      {errors.description && <small className="error">{errors.description}</small>}
      <label>Price per night (FCFA) <input type="number" name="price" value={form.price} onChange={handleChange} /></label>
      {errors.price && <small className="error">{errors.price}</small>}
      <label>
        Photo
        <select name="image" value={form.image} onChange={handleChange}>
          <option value="shared-room.jpg">Shared room</option>
          <option value="private-room.jpg">Private room</option>
          <option value="hostel-lounge.jpg">Lounge</option>
          <option value="shared-space.jpg">Shared space</option>
        </select>
      </label>
      <button className="button" type="submit">Add room</button>
    </form>
  );
}

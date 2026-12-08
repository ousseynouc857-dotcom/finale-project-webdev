import { useEffect, useState } from "react";
import { apiFetch, readError } from "../api.js";

export default function Home({ user, onNeedLogin }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookingRoom, setBookingRoom] = useState(null); // the room whose form is open

  // Load the rooms from the API: loading, error and data states (Lecture 8).
  useEffect(() => {
    let ignore = false;
    async function loadRooms() {
      try {
        const res = await apiFetch("/api/rooms");
        if (!res.ok) throw new Error((await readError(res)).message);
        const data = await res.json();
        if (!ignore) setRooms(data);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadRooms();
    return () => { ignore = true; };
  }, []);

  function handleBook(room) {
    if (!user) return onNeedLogin();
    setBookingRoom(room);
  }

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">A friendly base in Dakar, Senegal</p>
          <h1>Check in. Chill out. Explore Dakar.</h1>
          <p>Find a place to relax, meet fellow travelers and enjoy your stay.</p>
          <a className="button" href="#rooms">See the rooms</a>
        </div>
      </section>

      <section className="section-shell" id="rooms">
        <div className="section-heading">
          <p className="eyebrow">Stay your way</p>
          <h2>Room options</h2>
          <p>{user ? "Choose a room and send a booking request." : "Log in to book a room."}</p>
        </div>

        {loading && <p>Loading rooms... (the free server can take up to a minute to wake up)</p>}
        {error && <p role="alert" className="error">Could not load rooms: {error}</p>}
        {!loading && !error && rooms.length === 0 && <p>No rooms yet.</p>}

        <div className="room-grid">
          {rooms.map((room) => (
            <article className="room-card" key={room.id}>
              <img src={`/images/${room.image}`} alt={room.name} />
              <div>
                <h3>{room.name}</h3>
                <p className="room-price">
                  {room.price.toLocaleString("fr-FR")} FCFA <span>per night</span>
                </p>
                <p>{room.description}</p>
                {bookingRoom?.id === room.id ? (
                  <BookingForm room={room} onClose={() => setBookingRoom(null)} />
                ) : (
                  <button className="button" onClick={() => handleBook(room)}>Book this room</button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="section-shell">
          <p className="eyebrow">About OC19 LOUNGE</p>
          <h2>A place to land and feel at home.</h2>
          <p>Pause, recharge and connect with fellow travelers before or after exploring Dakar.</p>
        </div>
      </section>

      <section className="section-shell contact-section" id="contact">
        <p className="eyebrow">Get in touch</p>
        <h2>Ask us about your stay.</h2>
        <p><a href="mailto:ocisse@mydaust.org">ocisse@mydaust.org</a></p>
        <p><a href="tel:+221776193992">+221 77 619 39 92</a></p>
        <p>Dakar, Senegal</p>
      </section>
    </>
  );
}

// A controlled form: one state object, validated here AND again on the server (Lecture 8 + 9).
const EMPTY_FORM = { checkIn: "", checkOut: "", guests: "1" };

function BookingForm({ room, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.checkIn || !form.checkOut || form.checkOut <= form.checkIn) {
      setErrors({ checkOut: "Check-out must be after check-in." });
      return;
    }
    setSaving(true); // disable the button: no double booking (Lecture 9, double click)
    const res = await apiFetch("/api/bookings", {
      method: "POST",
      body: { roomId: room.id, checkIn: form.checkIn, checkOut: form.checkOut, guests: Number(form.guests) },
    });
    setSaving(false);
    if (!res.ok) {
      const { message, details } = await readError(res);
      setErrors(details);
      setMessage(message);
      return;
    }
    setForm(EMPTY_FORM);
    setErrors({});
    setMessage("Booking request sent! See it in My bookings.");
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label>
        Check-in
        <input type="date" name="checkIn" value={form.checkIn} onChange={handleChange} required />
      </label>
      {errors.checkIn && <small className="error">{errors.checkIn}</small>}
      <label>
        Check-out
        <input type="date" name="checkOut" value={form.checkOut} onChange={handleChange} required />
      </label>
      {errors.checkOut && <small className="error">{errors.checkOut}</small>}
      <label>
        Guests
        <select name="guests" value={form.guests} onChange={handleChange}>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      {message && <p role="alert">{message}</p>}
      <div className="row">
        <button className="button" type="submit" disabled={saving}>{saving ? "Sending..." : "Send request"}</button>
        <button className="link" type="button" onClick={onClose}>Close</button>
      </div>
    </form>
  );
}

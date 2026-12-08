import { useEffect, useState } from "react";
import { apiFetch, readError } from "../api.js";

// A guest's own bookings. The server only returns bookings that belong to this user.
export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      const res = await apiFetch("/api/bookings");
      if (ignore) return;
      if (res.ok) setBookings(await res.json());
      else setError((await readError(res)).message);
      setLoading(false);
    }
    load();
    return () => { ignore = true; };
  }, []);

  async function handleCancel(id) {
    const res = await apiFetch(`/api/bookings/${id}`, { method: "DELETE" });
    if (!res.ok) return setError((await readError(res)).message);
    setBookings((previous) => previous.filter((b) => b.id !== id)); // never mutate state
  }

  return (
    <section className="section-shell">
      <p className="eyebrow">Your stays</p>
      <h2>My bookings</h2>
      {loading && <p>Loading...</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {!loading && bookings.length === 0 && <p>You have no bookings yet.</p>}
      <ul className="list">
        {bookings.map((b) => (
          <li key={b.id}>
            <div>
              <strong>{b.roomName}</strong> · {b.checkIn} → {b.checkOut} · {b.guests} guest(s)
              <span className={`status ${b.status}`}>{b.status}</span>
            </div>
            <button className="link" onClick={() => handleCancel(b.id)}>Cancel</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

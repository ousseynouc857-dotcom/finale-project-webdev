import { useEffect, useState } from "react";
import { apiFetch, refresh, setAccessToken } from "./api.js";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  // The logged-in user (null = visitor) and which page is shown.
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("home");
  const [checking, setChecking] = useState(true);

  // When the app starts: are we still logged in? (refresh cookie → new access token)
  useEffect(() => {
    let ignore = false;
    refresh().then((loggedInUser) => {
      if (!ignore) {
        setUser(loggedInUser);
        setChecking(false);
      }
    });
    return () => { ignore = true; };
  }, []);

  function handleLogin(data) {
    setAccessToken(data.token);
    setUser(data.user);
    setPage("home");
  }

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setAccessToken(null);
    setUser(null);
    setPage("home");
  }

  return (
    <>
      <header className="site-header">
        <button className="brand" onClick={() => setPage("home")}>OC19 LOUNGE</button>
        <nav aria-label="Main navigation">
          <button onClick={() => setPage("home")}>Rooms</button>
          {user && <button onClick={() => setPage("bookings")}>My bookings</button>}
          {user?.role === "admin" && <button onClick={() => setPage("admin")}>Admin</button>}
          {user ? (
            <>
              <span className="hello">Hi, {user.name}</span>
              <button className="nav-contact" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <button className="nav-contact" onClick={() => setPage("login")}>Log in</button>
          )}
        </nav>
      </header>

      <main>
        {checking && <p className="section-shell">Loading...</p>}
        {!checking && page === "home" && <Home user={user} onNeedLogin={() => setPage("login")} />}
        {!checking && page === "login" && <Login onLogin={handleLogin} />}
        {!checking && page === "bookings" && user && <MyBookings />}
        {!checking && page === "admin" && user?.role === "admin" && <Admin />}
      </main>

      <footer className="site-footer">
        <span className="brand">OC19 LOUNGE</span>
        <p>Good stays. Good stories. See you in Dakar.</p>
      </footer>
    </>
  );
}

import { useState } from "react";
import { apiFetch, readError } from "../api.js";

// One page for both "Log in" and "Create an account".
export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" or "register"
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const res = await apiFetch(`/api/auth/${mode}`, { method: "POST", body: form });
    setSaving(false);
    if (!res.ok) {
      const { message, details } = await readError(res);
      setMessage(message);
      setErrors(details);
      return;
    }
    onLogin(await res.json()); // { token, user }
  }

  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setErrors({});
    setMessage("");
  }

  return (
    <section className="section-shell narrow">
      <p className="eyebrow">{mode === "login" ? "Welcome back" : "New guest"}</p>
      <h2>{mode === "login" ? "Log in" : "Create an account"}</h2>

      <form className="form" onSubmit={handleSubmit}>
        {mode === "register" && (
          <>
            <label>
              Name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
            {errors.name && <small className="error">{errors.name}</small>}
          </>
        )}
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>
        {errors.email && <small className="error">{errors.email}</small>}
        <label>
          Password
          <input type="password" name="password" value={form.password} onChange={handleChange} required minLength={mode === "register" ? 8 : undefined} />
        </label>
        {errors.password && <small className="error">{errors.password}</small>}

        {message && <p role="alert" className="error">{message}</p>}
        <button className="button" type="submit" disabled={saving}>
          {saving ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>

      <p>
        {mode === "login" ? "No account yet? " : "Already have an account? "}
        <button className="link" onClick={switchMode}>{mode === "login" ? "Create one" : "Log in"}</button>
      </p>
    </section>
  );
}

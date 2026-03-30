import { useState } from "react";

export default function AdminLogin({ onLogin, onBack, themeStyle }) {
  const [form, setForm] = useState({
    username: "",
    password: ""
  });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");

    try {
      await onLogin(form);
      setMessage("Admin access granted.");
    } catch (error) {
      setMessage(error.message || "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="admin-auth-shell" style={themeStyle}>
      <section className="admin-auth-card">
        <p className="section-label">Protected admin area</p>
        <h1>Sign in to manage the restaurant</h1>
        <p className="field-note">
          Use the manager account to update dishes, restaurant details, and stock.
        </p>

        <form className="manager-form" onSubmit={handleSubmit}>
          <input
            placeholder="Admin username"
            value={form.username}
            onChange={(event) =>
              setForm((current) => ({ ...current, username: event.target.value }))
            }
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(event) =>
              setForm((current) => ({ ...current, password: event.target.value }))
            }
            required
          />
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="field-note">
          Default login: <strong>admin</strong> / <strong>admin123</strong>
        </p>
        {message ? <p className="field-note">{message}</p> : null}

        <button type="button" className="button-secondary" onClick={onBack}>
          Back to customer view
        </button>
      </section>
    </main>
  );
}

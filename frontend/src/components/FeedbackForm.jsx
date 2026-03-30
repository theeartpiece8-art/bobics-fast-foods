import { useState } from "react";

export default function FeedbackForm({ onSubmit }) {
  const [form, setForm] = useState({
    name: "",
    rating: 5,
    message: ""
  });
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await onSubmit({
      ...form,
      rating: Number(form.rating)
    });
    setMessage(`Thanks ${result.name}, feedback saved.`);
    setForm({ name: "", rating: 5, message: "" });
  }

  return (
    <section className="form-panel feedback-grid">
      <div>
        <p className="section-label">Aftertaste</p>
        <h2>Leave feedback</h2>
        <p className="field-note">
          Short notes from customers help the team adjust dishes and service in real
          time.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Your name"
          value={form.name}
          onChange={(event) =>
            setForm((current) => ({ ...current, name: event.target.value }))
          }
          required
        />
        <select
          value={form.rating}
          onChange={(event) =>
            setForm((current) => ({ ...current, rating: event.target.value }))
          }
        >
          {[5, 4, 3, 2, 1].map((rating) => (
            <option key={rating} value={rating}>
              {rating} stars
            </option>
          ))}
        </select>
        <textarea
          placeholder="Tell us what hit the spot..."
          value={form.message}
          onChange={(event) =>
            setForm((current) => ({ ...current, message: event.target.value }))
          }
          required
        />
        <button type="submit">Send feedback</button>
      </form>

      {message ? <p className="field-note">{message}</p> : null}
    </section>
  );
}

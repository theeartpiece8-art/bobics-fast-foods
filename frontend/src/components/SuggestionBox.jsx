import { useState } from "react";

export default function SuggestionBox({ onSubmit }) {
  const [form, setForm] = useState({
    rating: 5,
    message: ""
  });
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    await onSubmit(form);
    setMessage("Anonymous suggestion sent to the team.");
    setForm({
      rating: 5,
      message: ""
    });
  }

  return (
    <section className="form-panel">
      <p className="section-label">Anonymous box</p>
      <h2>Leave a suggestion</h2>
      <p className="field-note">
        Share honest notes without adding your name. Great for menu ideas, service
        gaps, or venue improvements.
      </p>

      <form onSubmit={handleSubmit}>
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
          placeholder="What should we improve, add, or fix?"
          value={form.message}
          onChange={(event) =>
            setForm((current) => ({ ...current, message: event.target.value }))
          }
          required
        />
        <button type="submit">Send anonymous suggestion</button>
      </form>

      {message ? <p className="field-note">{message}</p> : null}
    </section>
  );
}

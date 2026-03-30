import { useState } from "react";

export default function InquiryForm({ onSubmit }) {
  const [form, setForm] = useState({
    name: "",
    contact: "",
    topic: "Order issue",
    message: ""
  });
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await onSubmit(form);
    setMessage(
      `Inquiry logged for ${result.name}. Customer service can follow up through ${result.contact}.`
    );
    setForm({
      name: "",
      contact: "",
      topic: "Order issue",
      message: ""
    });
  }

  return (
    <section className="form-panel">
      <p className="section-label">Customer service</p>
      <h2>Send an inquiry</h2>
      <p className="field-note">
        Use this for missing items, late delivery, event catering, or anything that
        needs a human reply.
      </p>

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Your name"
          value={form.name}
          onChange={(event) =>
            setForm((current) => ({ ...current, name: event.target.value }))
          }
          required
        />
        <input
          placeholder="Phone number or email"
          value={form.contact}
          onChange={(event) =>
            setForm((current) => ({ ...current, contact: event.target.value }))
          }
          required
        />
        <select
          value={form.topic}
          onChange={(event) =>
            setForm((current) => ({ ...current, topic: event.target.value }))
          }
        >
          <option>Order issue</option>
          <option>Delivery question</option>
          <option>Catering request</option>
          <option>General support</option>
        </select>
        <textarea
          placeholder="Tell the team what you need help with"
          value={form.message}
          onChange={(event) =>
            setForm((current) => ({ ...current, message: event.target.value }))
          }
          required
        />
        <button type="submit">Send inquiry</button>
      </form>

      {message ? <p className="field-note">{message}</p> : null}
    </section>
  );
}

import { db } from "./db.js";

export function getFeedback() {
  return db
    .prepare(
      `SELECT
        id,
        name,
        rating,
        message,
        anonymous,
        type,
        created_at AS createdAt
      FROM feedback_entries
      ORDER BY id DESC`
    )
    .all()
    .map((entry) => ({
      ...entry,
      rating: Number(entry.rating),
      anonymous: Boolean(entry.anonymous)
    }));
}

export function addFeedback(entry) {
  const createdAt = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO feedback_entries (
        name,
        rating,
        message,
        anonymous,
        type,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      entry.name || null,
      Number(entry.rating),
      entry.message,
      entry.anonymous ? 1 : 0,
      entry.type || "feedback",
      createdAt
    );

  return db
    .prepare(
      `SELECT
        id,
        name,
        rating,
        message,
        anonymous,
        type,
        created_at AS createdAt
      FROM feedback_entries
      WHERE id = ?`
    )
    .get(result.lastInsertRowid);
}

import { db } from "./db.js";

export function getInquiries() {
  return db
    .prepare(
      `SELECT
        id,
        name,
        contact,
        topic,
        message,
        status,
        created_at AS createdAt
      FROM inquiries
      ORDER BY id DESC`
    )
    .all();
}

export function addInquiry(entry) {
  const createdAt = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO inquiries (
        name,
        contact,
        topic,
        message,
        status,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      entry.name,
      entry.contact,
      entry.topic,
      entry.message,
      entry.status || "Open",
      createdAt
    );

  return db
    .prepare(
      `SELECT
        id,
        name,
        contact,
        topic,
        message,
        status,
        created_at AS createdAt
      FROM inquiries
      WHERE id = ?`
    )
    .get(result.lastInsertRowid);
}

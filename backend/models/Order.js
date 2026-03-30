import { db } from "./db.js";

export function getOrders() {
  return db
    .prepare(
      `SELECT
        id,
        customer_name AS customerName,
        items_json AS itemsJson,
        customer_location_json AS customerLocationJson,
        delivery_notes AS deliveryNotes,
        created_at AS createdAt
      FROM orders
      ORDER BY id DESC`
    )
    .all()
    .map(mapOrderRecord);
}

export function addOrder(order) {
  const createdAt = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO orders (
        customer_name,
        items_json,
        customer_location_json,
        delivery_notes,
        created_at
      ) VALUES (?, ?, ?, ?, ?)`
    )
    .run(
      order.customerName,
      JSON.stringify(order.items || []),
      order.customerLocation ? JSON.stringify(order.customerLocation) : null,
      order.deliveryNotes || "",
      createdAt
    );

  const saved = db
    .prepare(
      `SELECT
        id,
        customer_name AS customerName,
        items_json AS itemsJson,
        customer_location_json AS customerLocationJson,
        delivery_notes AS deliveryNotes,
        created_at AS createdAt
      FROM orders
      WHERE id = ?`
    )
    .get(result.lastInsertRowid);

  return mapOrderRecord(saved);
}

function mapOrderRecord(order) {
  return {
    id: order.id,
    customerName: order.customerName,
    items: safeParse(order.itemsJson, []),
    customerLocation: safeParse(order.customerLocationJson, null),
    deliveryNotes: order.deliveryNotes,
    createdAt: order.createdAt
  };
}

function safeParse(value, fallback) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

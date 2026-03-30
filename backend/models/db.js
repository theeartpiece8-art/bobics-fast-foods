import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dataDir = path.resolve(process.cwd(), "data");
mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "memberships.sqlite");

export const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    tier TEXT NOT NULL,
    joined_at TEXT NOT NULL
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    in_stock INTEGER NOT NULL DEFAULT 1,
    recipe_notes TEXT NOT NULL DEFAULT '',
    youtube_url TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS restaurant_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    address TEXT NOT NULL,
    open_hours TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    delivery_notes TEXT NOT NULL,
    theme_primary TEXT NOT NULL DEFAULT '#f67e37',
    theme_secondary TEXT NOT NULL DEFAULT '#ffc378',
    theme_surface TEXT NOT NULL DEFAULT '#241813',
    theme_text TEXT NOT NULL DEFAULT '#f7efe1',
    theme_background TEXT NOT NULL DEFAULT '#150f0c',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    items_json TEXT NOT NULL,
    customer_location_json TEXT,
    delivery_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    rating REAL NOT NULL,
    message TEXT NOT NULL,
    anonymous INTEGER NOT NULL DEFAULT 0,
    type TEXT NOT NULL DEFAULT 'feedback',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact TEXT NOT NULL,
    topic TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Open',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

ensureColumn("restaurant_profile", "theme_primary", "TEXT NOT NULL DEFAULT '#f67e37'");
ensureColumn("restaurant_profile", "theme_secondary", "TEXT NOT NULL DEFAULT '#ffc378'");
ensureColumn("restaurant_profile", "theme_surface", "TEXT NOT NULL DEFAULT '#241813'");
ensureColumn("restaurant_profile", "theme_text", "TEXT NOT NULL DEFAULT '#f7efe1'");
ensureColumn("restaurant_profile", "theme_background", "TEXT NOT NULL DEFAULT '#150f0c'");

function ensureColumn(tableName, columnName, definition) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const exists = columns.some((column) => column.name === columnName);

  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

import crypto from "node:crypto";
import { db } from "./db.js";

const DEFAULT_USERNAME = process.env.ADMIN_USERNAME || "admin";
const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || "addictive-flavours-admin-secret";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

ensureDefaultAdmin();

export function loginAdmin(username, password) {
  const admin = db
    .prepare(
      `SELECT id, username, password_hash AS passwordHash
       FROM admins
       WHERE lower(username) = lower(?)`
    )
    .get(username);

  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    return null;
  }

  return {
    token: signToken({
      sub: admin.id,
      username: admin.username,
      exp: Date.now() + TOKEN_TTL_MS
    }),
    admin: {
      id: admin.id,
      username: admin.username
    }
  };
}

export function verifyAdminToken(token) {
  if (!token) {
    return null;
  }

  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    return null;
  }

  const expected = sign(encodedPayload);

  if (!safeEqual(signature, expected)) {
    return null;
  }

  const payload = safeParse(encodedPayload);

  if (!payload || payload.exp < Date.now()) {
    return null;
  }

  return {
    id: payload.sub,
    username: payload.username
  };
}

function ensureDefaultAdmin() {
  const count = db.prepare("SELECT COUNT(*) AS count FROM admins").get();

  if (count.count > 0) {
    return;
  }

  db.prepare(
    `INSERT INTO admins (username, password_hash, created_at)
     VALUES (?, ?, ?)`
  ).run(DEFAULT_USERNAME, hashPassword(DEFAULT_PASSWORD), new Date().toISOString());
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, hash] = String(storedHash || "").split(":");

  if (!salt || !hash) {
    return false;
  }

  const incoming = crypto.scryptSync(password, salt, 64).toString("hex");
  return safeEqual(incoming, hash);
}

function signToken(payload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

function sign(value) {
  return crypto.createHmac("sha256", TOKEN_SECRET).update(value).digest("base64url");
}

function safeParse(encodedPayload) {
  try {
    return JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

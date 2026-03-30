import crypto from "node:crypto";
import { db } from "./db.js";

const promotions = [
  {
    id: 1,
    title: "Members-only grill combo",
    description: "Get a free bottled drink with any signature wrap after 7pm.",
    badge: "Tonight only"
  },
  {
    id: 2,
    title: "Early access specials",
    description: "Members see limited weekend drops before they hit the public menu.",
    badge: "Preview access"
  },
  {
    id: 3,
    title: "Loyalty pricing",
    description: "Unlock 10% off every third order placed through your account.",
    badge: "Recurring perk"
  }
];

export function getPromotions() {
  return promotions;
}

export function createMember(member) {
  const existing = db
    .prepare("SELECT id FROM members WHERE lower(email) = lower(?)")
    .get(member.email);

  if (existing) {
    return { error: "A membership account already exists for this email." };
  }

  const joinedAt = new Date().toISOString();
  const passwordHash = hashPassword(member.password);

  const result = db
    .prepare(
      `INSERT INTO members (name, email, password_hash, tier, joined_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(member.name, member.email, passwordHash, "Flavour Club", joinedAt);

  const newMember = db
    .prepare(
      "SELECT id, name, email, tier, joined_at AS joinedAt FROM members WHERE id = ?"
    )
    .get(result.lastInsertRowid);

  return sanitizeMember(newMember);
}

export function signInMember(email, password) {
  const member = db
    .prepare(
      `SELECT
        id,
        name,
        email,
        tier,
        joined_at AS joinedAt,
        password_hash AS passwordHash
      FROM members
      WHERE lower(email) = lower(?)`
    )
    .get(email);

  if (!member || !verifyPassword(password, member.passwordHash)) {
    return null;
  }

  return sanitizeMember(member);
}

export function listMembers() {
  const members = db
    .prepare(
      "SELECT id, name, email, tier, joined_at AS joinedAt FROM members ORDER BY id DESC"
    )
    .all();

  return members.map(sanitizeMember);
}

function sanitizeMember(member) {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    tier: member.tier,
    joinedAt: member.joinedAt
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, hash] = storedHash.split(":");

  if (!salt || !hash) {
    return false;
  }

  const incoming = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(incoming, "hex"), Buffer.from(hash, "hex"));
}

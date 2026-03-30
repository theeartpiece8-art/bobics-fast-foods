import { verifyAdminToken } from "../models/Admin.js";

export function requireAdminAuth(request, response, next) {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  const admin = verifyAdminToken(token);

  if (!admin) {
    return response.status(401).json({ error: "Admin authentication required." });
  }

  request.admin = admin;
  return next();
}

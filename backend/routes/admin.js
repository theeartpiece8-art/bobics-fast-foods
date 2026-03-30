import { Router } from "express";
import { loginAdmin, verifyAdminToken } from "../models/Admin.js";

const router = Router();

router.post("/login", (request, response) => {
  const { username, password } = request.body;

  if (!username || !password) {
    return response
      .status(400)
      .json({ error: "Username and password are required." });
  }

  const session = loginAdmin(username, password);

  if (!session) {
    return response.status(401).json({ error: "Invalid admin credentials." });
  }

  return response.json(session);
});

router.get("/session", (request, response) => {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  const admin = verifyAdminToken(token);

  if (!admin) {
    return response.status(401).json({ error: "Admin session expired." });
  }

  return response.json({ admin });
});

export default router;

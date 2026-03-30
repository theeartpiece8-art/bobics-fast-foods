import { Router } from "express";
import {
  createMember,
  getPromotions,
  listMembers,
  signInMember
} from "../models/Member.js";

const router = Router();

router.get("/offers", (_request, response) => {
  response.json(getPromotions());
});

router.get("/", (_request, response) => {
  response.json(listMembers());
});

router.post("/signup", (request, response) => {
  const { name, email, password } = request.body;

  if (!name || !email || !password) {
    return response.status(400).json({ error: "Invalid membership payload." });
  }

  const member = createMember({ name, email, password });

  if (member.error) {
    return response.status(409).json(member);
  }

  return response.status(201).json({
    member,
    offers: getPromotions()
  });
});

router.post("/signin", (request, response) => {
  const { email, password } = request.body;

  if (!email || !password) {
    return response.status(400).json({ error: "Email and password are required." });
  }

  const member = signInMember(email, password);

  if (!member) {
    return response.status(401).json({ error: "Membership account not found." });
  }

  return response.json({
    member,
    offers: getPromotions()
  });
});

export default router;

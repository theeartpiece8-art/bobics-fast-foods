import { Router } from "express";
import { addInquiry, getInquiries } from "../models/Inquiry.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json(getInquiries());
});

router.post("/", (request, response) => {
  const { name, contact, topic, message } = request.body;

  if (!name || !contact || !topic || !message) {
    return response.status(400).json({ error: "Invalid inquiry payload." });
  }

  const inquiry = addInquiry({
    name,
    contact,
    topic,
    message,
    status: "Open"
  });

  return response.status(201).json(inquiry);
});

export default router;

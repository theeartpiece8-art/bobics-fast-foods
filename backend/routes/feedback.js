import { Router } from "express";
import { addFeedback, getFeedback } from "../models/Feedback.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json(getFeedback());
});

router.post("/", (request, response) => {
  const { name, rating, message, anonymous, type } = request.body;

  if (!message || Number.isNaN(Number(rating))) {
    return response.status(400).json({ error: "Invalid feedback payload." });
  }

  const entry = addFeedback({
    name: anonymous ? "Anonymous" : name,
    rating: Number(rating),
    message,
    anonymous: Boolean(anonymous),
    type: type || "feedback"
  });

  return response.status(201).json(entry);
});

export default router;

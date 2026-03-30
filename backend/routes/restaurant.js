import { Router } from "express";
import {
  getRestaurantProfile,
  updateRestaurantProfile
} from "../models/Restaurant.js";
import { requireAdminAuth } from "../middleware/requireAdminAuth.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json(getRestaurantProfile());
});

router.put("/", requireAdminAuth, (request, response) => {
  const currentProfile = getRestaurantProfile();
  const {
    name,
    tagline,
    address,
    openHours,
    latitude,
    longitude,
    deliveryNotes,
    themePrimary,
    themeSecondary,
    themeSurface,
    themeText,
    themeBackground
  } = request.body;

  if (
    !name ||
    !tagline ||
    !address ||
    !openHours ||
    Number.isNaN(Number(latitude)) ||
    Number.isNaN(Number(longitude)) ||
    !deliveryNotes
  ) {
    return response.status(400).json({ error: "Invalid restaurant profile." });
  }

  const profile = updateRestaurantProfile({
    name,
    tagline,
    address,
    openHours,
    latitude: Number(latitude),
    longitude: Number(longitude),
    deliveryNotes,
    themePrimary: themePrimary || currentProfile.themePrimary,
    themeSecondary: themeSecondary || currentProfile.themeSecondary,
    themeSurface: themeSurface || currentProfile.themeSurface,
    themeText: themeText || currentProfile.themeText,
    themeBackground: themeBackground || currentProfile.themeBackground
  });

  return response.json(profile);
});

export default router;

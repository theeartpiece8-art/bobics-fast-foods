import { db } from "./db.js";

const DEFAULT_RESTAURANT_PROFILE = {
  name: "Addictive Flavours",
  tagline: "Fast comfort food with a little street-side swagger.",
  address: "Plot 18, Kisaasi Road, Kampala",
  openHours: "Mon-Sun, 10:00 AM - 11:00 PM",
  latitude: 0.3656,
  longitude: 32.5703,
  deliveryNotes: "We deliver best when your live location is shared at checkout.",
  themePrimary: "#f67e37",
  themeSecondary: "#ffc378",
  themeSurface: "#241813",
  themeText: "#f7efe1",
  themeBackground: "#150f0c"
};

seedRestaurantProfile();

export function getRestaurantProfile() {
  const profile = db
    .prepare(
      `SELECT
        id,
        name,
        tagline,
        address,
        open_hours AS openHours,
        latitude,
        longitude,
        delivery_notes AS deliveryNotes,
        theme_primary AS themePrimary,
        theme_secondary AS themeSecondary,
        theme_surface AS themeSurface,
        theme_text AS themeText,
        theme_background AS themeBackground,
        updated_at AS updatedAt
      FROM restaurant_profile
      WHERE id = 1`
    )
    .get();

  return {
    ...DEFAULT_RESTAURANT_PROFILE,
    ...profile,
    latitude: Number(profile?.latitude ?? DEFAULT_RESTAURANT_PROFILE.latitude),
    longitude: Number(profile?.longitude ?? DEFAULT_RESTAURANT_PROFILE.longitude)
  };
}

export function updateRestaurantProfile(profile) {
  const current = getRestaurantProfile();
  const nextProfile = {
    ...current,
    ...profile,
    updatedAt: new Date().toISOString()
  };

  db.prepare(
    `UPDATE restaurant_profile
     SET
       name = ?,
       tagline = ?,
       address = ?,
       open_hours = ?,
       latitude = ?,
       longitude = ?,
       delivery_notes = ?,
       theme_primary = ?,
       theme_secondary = ?,
       theme_surface = ?,
       theme_text = ?,
       theme_background = ?,
       updated_at = ?
     WHERE id = 1`
  ).run(
    nextProfile.name,
    nextProfile.tagline,
    nextProfile.address,
    nextProfile.openHours,
    Number(nextProfile.latitude),
    Number(nextProfile.longitude),
    nextProfile.deliveryNotes,
    nextProfile.themePrimary,
    nextProfile.themeSecondary,
    nextProfile.themeSurface,
    nextProfile.themeText,
    nextProfile.themeBackground,
    nextProfile.updatedAt
  );

  return getRestaurantProfile();
}

function seedRestaurantProfile() {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM restaurant_profile").get();

  if (existing.count > 0) {
    return;
  }

  const timestamp = new Date().toISOString();

  db.prepare(
    `INSERT INTO restaurant_profile (
      id,
      name,
      tagline,
      address,
      open_hours,
      latitude,
      longitude,
      delivery_notes,
      theme_primary,
      theme_secondary,
      theme_surface,
      theme_text,
      theme_background,
      updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    DEFAULT_RESTAURANT_PROFILE.name,
    DEFAULT_RESTAURANT_PROFILE.tagline,
    DEFAULT_RESTAURANT_PROFILE.address,
    DEFAULT_RESTAURANT_PROFILE.openHours,
    DEFAULT_RESTAURANT_PROFILE.latitude,
    DEFAULT_RESTAURANT_PROFILE.longitude,
    DEFAULT_RESTAURANT_PROFILE.deliveryNotes,
    DEFAULT_RESTAURANT_PROFILE.themePrimary,
    DEFAULT_RESTAURANT_PROFILE.themeSecondary,
    DEFAULT_RESTAURANT_PROFILE.themeSurface,
    DEFAULT_RESTAURANT_PROFILE.themeText,
    DEFAULT_RESTAURANT_PROFILE.themeBackground,
    timestamp
  );
}

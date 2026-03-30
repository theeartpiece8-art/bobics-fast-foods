import { Router } from "express";
import {
  addMenuItem,
  getMenuItems,
  removeMenuItem,
  updateMenuItem
} from "../models/MenuItem.js";
import { requireAdminAuth } from "../middleware/requireAdminAuth.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json(getMenuItems());
});

router.post("/", requireAdminAuth, (request, response) => {
  const {
    name,
    description,
    category,
    price,
    imageUrl,
    recipeNotes,
    youtubeUrl,
    inStock
  } = request.body;

  if (!name || !description || !category || Number.isNaN(Number(price))) {
    return response.status(400).json({ error: "Invalid menu item payload." });
  }

  const item = addMenuItem({
    name,
    description,
    category,
    price: Number(price),
    inStock: inStock !== false,
    imageUrl: imageUrl || "",
    recipeNotes: recipeNotes || "",
    youtubeUrl: youtubeUrl || ""
  });

  return response.status(201).json(item);
});

router.put("/:id", requireAdminAuth, (request, response) => {
  const id = Number(request.params.id);
  const {
    name,
    description,
    category,
    price,
    imageUrl,
    recipeNotes,
    youtubeUrl,
    inStock
  } = request.body;

  if (Number.isNaN(id)) {
    return response.status(400).json({ error: "Invalid menu item id." });
  }

  const updates = {};

  if (name) {
    updates.name = name;
  }

  if (description) {
    updates.description = description;
  }

  if (category) {
    updates.category = category;
  }

  if (price !== undefined) {
    if (Number.isNaN(Number(price))) {
      return response.status(400).json({ error: "Invalid menu price." });
    }

    updates.price = Number(price);
  }

  if (imageUrl !== undefined) {
    updates.imageUrl = imageUrl;
  }

  if (recipeNotes !== undefined) {
    updates.recipeNotes = recipeNotes;
  }

  if (youtubeUrl !== undefined) {
    updates.youtubeUrl = youtubeUrl;
  }

  if (inStock !== undefined) {
    updates.inStock = Boolean(inStock);
  }

  const item = updateMenuItem(id, updates);

  if (!item) {
    return response.status(404).json({ error: "Menu item not found." });
  }

  return response.json(item);
});

router.delete("/:id", requireAdminAuth, (request, response) => {
  const id = Number(request.params.id);

  if (Number.isNaN(id)) {
    return response.status(400).json({ error: "Invalid menu item id." });
  }

  const item = removeMenuItem(id);

  if (!item) {
    return response.status(404).json({ error: "Menu item not found." });
  }

  return response.json({ success: true, item });
});

export default router;

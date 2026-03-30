import { db } from "./db.js";

const DEFAULT_MENU_ITEMS = [
  {
    name: "Smoky Rolex Stack",
    description: "Layered chapati wraps with eggs, greens, and pepper relish.",
    category: "Signature",
    price: 12000,
    inStock: true,
    recipeNotes:
      "Chapati is warmed on a flat pan, then layered with eggs, sauteed greens, tomatoes, and a pepper relish before the wrap is rolled and toasted.",
    youtubeUrl: "https://www.youtube.com/results?search_query=ugandan+rolex+recipe",
    imageUrl:
      "https://images.unsplash.com/photo-1513442542250-854d436a73f2?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "Firecracker Wings",
    description: "Sticky wings tossed in tamarind chilli glaze.",
    category: "Hot Picks",
    price: 18000,
    inStock: true,
    recipeNotes:
      "Chicken wings are marinated, oven-roasted until crisp, then lacquered in a tamarind, chilli, garlic, and honey glaze right before service.",
    youtubeUrl: "https://www.youtube.com/results?search_query=sticky+chilli+wings+recipe",
    imageUrl:
      "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=80"
  },
  {
    name: "Mango Fizz Cooler",
    description: "Icy mango, lime, and mint with a sparkling finish.",
    category: "Drinks",
    price: 9000,
    inStock: true,
    recipeNotes:
      "Fresh mango is blended with lime, strained over ice, and topped with sparkling soda before mint is bruised in for aroma.",
    youtubeUrl: "https://www.youtube.com/results?search_query=mango+lime+cooler+recipe",
    imageUrl:
      "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=80"
  }
];

seedMenuItems();

export function getMenuItems() {
  return db
    .prepare(
      `SELECT
        id,
        name,
        description,
        category,
        price,
        in_stock AS inStock,
        recipe_notes AS recipeNotes,
        youtube_url AS youtubeUrl,
        image_url AS imageUrl
      FROM menu_items
      ORDER BY id ASC`
    )
    .all()
    .map(normalizeMenuItem);
}

export function addMenuItem(item) {
  const timestamp = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO menu_items (
        name,
        description,
        category,
        price,
        in_stock,
        recipe_notes,
        youtube_url,
        image_url,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      item.name,
      item.description,
      item.category,
      Number(item.price),
      item.inStock === false ? 0 : 1,
      item.recipeNotes || "",
      item.youtubeUrl || "",
      item.imageUrl || "",
      timestamp,
      timestamp
    );

  return getMenuItemById(result.lastInsertRowid);
}

export function updateMenuItem(id, updates) {
  const current = getMenuItemById(id);

  if (!current) {
    return null;
  }

  const nextItem = {
    ...current,
    ...updates
  };

  db.prepare(
    `UPDATE menu_items
     SET
       name = ?,
       description = ?,
       category = ?,
       price = ?,
       in_stock = ?,
       recipe_notes = ?,
       youtube_url = ?,
       image_url = ?,
       updated_at = ?
     WHERE id = ?`
  ).run(
    nextItem.name,
    nextItem.description,
    nextItem.category,
    Number(nextItem.price),
    nextItem.inStock === false ? 0 : 1,
    nextItem.recipeNotes || "",
    nextItem.youtubeUrl || "",
    nextItem.imageUrl || "",
    new Date().toISOString(),
    id
  );

  return getMenuItemById(id);
}

export function removeMenuItem(id) {
  const item = getMenuItemById(id);

  if (!item) {
    return null;
  }

  db.prepare("DELETE FROM menu_items WHERE id = ?").run(id);
  return item;
}

function getMenuItemById(id) {
  const item = db
    .prepare(
      `SELECT
        id,
        name,
        description,
        category,
        price,
        in_stock AS inStock,
        recipe_notes AS recipeNotes,
        youtube_url AS youtubeUrl,
        image_url AS imageUrl
      FROM menu_items
      WHERE id = ?`
    )
    .get(id);

  return item ? normalizeMenuItem(item) : null;
}

function normalizeMenuItem(item) {
  return {
    ...item,
    price: Number(item.price),
    inStock: Boolean(item.inStock)
  };
}

function seedMenuItems() {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM menu_items").get();

  if (existing.count > 0) {
    return;
  }

  const statement = db.prepare(
    `INSERT INTO menu_items (
      name,
      description,
      category,
      price,
      in_stock,
      recipe_notes,
      youtube_url,
      image_url,
      created_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const timestamp = new Date().toISOString();

  DEFAULT_MENU_ITEMS.forEach((item) => {
    statement.run(
      item.name,
      item.description,
      item.category,
      item.price,
      item.inStock ? 1 : 0,
      item.recipeNotes,
      item.youtubeUrl,
      item.imageUrl,
      timestamp,
      timestamp
    );
  });
}

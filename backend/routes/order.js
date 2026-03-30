import { Router } from "express";
import { addOrder, getOrders } from "../models/Order.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json(getOrders());
});

router.post("/", (request, response) => {
  const {
    customerName,
    items,
    customerLocation,
    deliveryNotes
  } = request.body;

  if (!customerName || !Array.isArray(items) || items.length === 0) {
    return response.status(400).json({ error: "Invalid order payload." });
  }

  const normalizedItems = items
    .map((item) => ({
      itemId: Number(item.itemId),
      itemName: item.itemName,
      quantity: Number(item.quantity)
    }))
    .filter(
      (item) =>
        !Number.isNaN(item.itemId) &&
        item.itemName &&
        !Number.isNaN(item.quantity) &&
        item.quantity > 0
    );

  if (normalizedItems.length === 0) {
    return response.status(400).json({ error: "Order must include valid items." });
  }

  const order = addOrder({
    customerName,
    items: normalizedItems,
    customerLocation:
      customerLocation &&
      !Number.isNaN(Number(customerLocation.latitude)) &&
      !Number.isNaN(Number(customerLocation.longitude))
        ? {
            latitude: Number(customerLocation.latitude),
            longitude: Number(customerLocation.longitude)
          }
        : null,
    deliveryNotes: deliveryNotes || ""
  });

  return response.status(201).json(order);
});

export default router;

import express from "express";
import cors from "cors";
import menuRouter from "./routes/menu.js";
import orderRouter from "./routes/order.js";
import feedbackRouter from "./routes/feedback.js";
import restaurantRouter from "./routes/restaurant.js";
import inquiryRouter from "./routes/inquiry.js";
import memberRouter from "./routes/member.js";
import adminRouter from "./routes/admin.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/", (_request, response) => {
  response.json({ message: "Addictive Flavours API is running." });
});

app.use("/api/menu", menuRouter);
app.use("/api/order", orderRouter);
app.use("/api/feedback", feedbackRouter);
app.use("/api/restaurant", restaurantRouter);
app.use("/api/inquiry", inquiryRouter);
app.use("/api/member", memberRouter);
app.use("/api/admin", adminRouter);

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

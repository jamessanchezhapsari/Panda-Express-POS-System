import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ENV } from "./env.js";
import auth from "./routes/auth.js";
import menu from "./routes/menu-items.js";
import order from "./routes/order.js";
import comboTypes from "./routes/combo-types.js";
import images from "./routes/images.js";

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: ENV.FRONTEND_ORIGINS,
    credentials: true,
  })
);

// API routes
app.use("/api/auth", auth);
app.use("/api/menu-items", menu);
app.use("/api/order", order);
app.use("/api/combo-types", comboTypes);
app.use("/api/images", images);

app.listen(ENV.PORT, () => {
  console.log(`Server running on port ${ENV.PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
});

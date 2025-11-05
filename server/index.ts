import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ENV } from "./env";

import auth from "./routes/auth";
import menu from "./routes/menu-items";
import order from "./routes/order";
import inventory from "./routes/inventory";

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: ENV.FRONTEND_ORIGINS, 
    credentials: true,
  })
);

app.use("/api/auth", auth);
app.use("/api/menu-items", menu);
app.use("/api/order", order);
app.use("/api/inventory", inventory);

app.listen(ENV.PORT, () => {
  console.log(`API on :${ENV.PORT}`);
});

import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ENV } from "./env";
import auth from "./routes/auth";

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

app.listen(ENV.PORT, () => {
  console.log(`API on :${ENV.PORT}`);
});

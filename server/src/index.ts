import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { ENV } from "./env.js";
import auth from "./routes/auth.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// Serve static files from the dist directory in production
if (process.env.NODE_ENV === "production") {
  // Path is relative to server/dist/index.js, so we need to go up two levels to project root
  const distPath = path.join(__dirname, "../../dist");
  app.use(express.static(distPath));

  // Handle client-side routing - serve index.html for all non-API routes
  app.use((req: Request, res: Response) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(ENV.PORT, () => {
  console.log(`Server running on port ${ENV.PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
});

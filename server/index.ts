import "dotenv/config";
import express from "express";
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

// Serve static files from the Vite build output (in production)
if (process.env.NODE_ENV === "production") {
  const distPath = path.join(__dirname, "../../dist");
  console.log("Serving static files from:", distPath);
  console.log("Current __dirname:", __dirname);
  console.log("Current working directory:", process.cwd());
  
  // Check if dist directory exists
  const fs = await import('fs');
  try {
    const files = fs.readdirSync(distPath);
    console.log("Files in dist:", files);
    if (fs.existsSync(path.join(distPath, 'assets'))) {
      const assets = fs.readdirSync(path.join(distPath, 'assets'));
      console.log("Assets:", assets);
    }
  } catch (err) {
    console.error("Error reading dist directory:", err);
  }

  // Serve static files with proper MIME types
  app.use(
    express.static(distPath, {
      maxAge: "1d",
      setHeaders: (res, filepath) => {
        console.log("Serving file:", filepath);
        if (filepath.endsWith(".js")) {
          res.setHeader("Content-Type", "application/javascript");
        } else if (filepath.endsWith(".css")) {
          res.setHeader("Content-Type", "text/css");
        }
      },
    })
  );

  // Handle client-side routing - send index.html for all non-API routes
  app.use((req, res) => {
    console.log("Fallback to index.html for:", req.url);
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(ENV.PORT, () => {
  console.log(`Server running on port ${ENV.PORT}`);
  if (process.env.NODE_ENV === "production") {
    console.log("Serving static frontend files");
  }
});

/**
 * @fileoverview Main Express server entry point.
 * Configures middleware, routes, and starts the HTTP server with WebSocket support.
 * @module index
 */

import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ENV } from "./env.js";
import auth from "./routes/auth.js";
import menu from "./routes/menu-items.js";
import order from "./routes/order.js";
import comboTypes from "./routes/combo-types.js";
import manager from "./routes/manager.js";
import inventory from "./routes/inventory.js";
import kiosk from "./routes/kiosk.js";
import kioskManagement from "./routes/kiosk-management.js";
import kitchen from "./routes/kitchen.js";
import kitchenStatus from "./routes/kitchen-status.js";
import customer from "./routes/customer.js";
import translate from "./routes/translate.js";
import weather from "./routes/weather.js";
import systemSettings from "./routes/system-settings.js";
import premiumSettings from "./routes/premiumSettings.js";

const app = express();

// Logging middleware for all requests
app.use((req, res, next) => {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  console.log(`\n[${timestamp}] Incoming Request:`);
  console.log(`  Method: ${req.method}`);
  console.log(`  Path: ${req.path}`);
  console.log(`  Query:`, req.query);
  console.log(`  Headers:`, {
    "content-type": req.headers["content-type"],
    "user-agent": req.headers["user-agent"],
    origin: req.headers.origin,
  });

  // Log response when it's sent
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`[${timestamp}] Response Sent:`);
    console.log(`  Status: ${res.statusCode}`);
    console.log(`  Duration: ${duration}ms`);
  });

  next();
});

app.use(express.json());
app.use(cookieParser());

console.log("\nCORS Configuration:");
console.log("Allowed Origins:", ENV.FRONTEND_ORIGINS);
console.log("Credentials Enabled: true");

app.use(
  cors({
    origin: ENV.FRONTEND_ORIGINS,
    credentials: true,
  })
);

// API routes
console.log("\nRegistering API Routes:");
console.log("  /api/auth");
console.log("  /api/menu-items");
console.log("  /api/order");
console.log("  /api/combo-types");
console.log("  /api/manager");
console.log("  /api/inventory");
console.log("  /api/kiosk");
console.log("  /api/kiosk-management");
console.log("  /api/kitchen");
console.log("  /api/kitchen-status");
console.log("  /api/customer");
console.log("  /api/weather");
console.log("  /api/system-settings");
console.log("  /api/premium-settings");

app.use("/api/auth", auth);
app.use("/api/menu-items", menu);
app.use("/api/order", order);
app.use("/api/combo-types", comboTypes);
app.use("/api/manager", manager);
app.use("/api/inventory", inventory);
app.use("/api/kiosk", kiosk);
app.use("/api/kiosk-management", kioskManagement);
app.use("/api/kitchen", kitchen);
app.use("/api/kitchen-status", kitchenStatus);
app.use("/api/customer", customer);
app.use("/api/translate", translate);
app.use("/api/weather", weather);
app.use("/api/system-settings", systemSettings);
app.use("/api/premium-settings", premiumSettings);

// Health check endpoint for UptimeRobot and other monitoring services
app.head("/", (req, res) => {
  res.status(200).end();
});

app.get("/", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Panda Express API Server",
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  console.log(`[404] Route not found: ${req.method} ${req.path}`);
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("\nUNHANDLED ERROR:");
    console.error("Path:", req.path);
    console.error("Method:", req.method);
    console.error("Error:", err);
    console.error("Stack:", err.stack);
    res.status(500).json({ error: "Internal server error" });
  }
);

// Create an HTTP server and attach WS to it
const server = http.createServer(app);
import { initWebSocket } from "./ws.js";
initWebSocket(server as any);

server.listen(ENV.PORT, () => {
  console.log("\n--------------------------------------------------");
  console.log("SERVER STARTED");
  console.log("--------------------------------------------------");
  console.log(`Port: ${ENV.PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`Database SSL: ${ENV.DB_SSL ? "Enabled" : "Disabled"}`);
  console.log(`Cookie Secure: ${ENV.COOKIE_SECURE ? "Enabled" : "Disabled"}`);
  console.log(`Time: ${new Date().toISOString()}`);
  console.log("--------------------------------------------------\n");
});

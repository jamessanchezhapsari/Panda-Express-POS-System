import { createServer } from "http";
import { WebSocketServer } from "ws";
import pool from "./db.js";

let wss: WebSocketServer | null = null;

export function initWebSocket(server: ReturnType<typeof createServer>) {
  if (wss) return wss;
  wss = new WebSocketServer({ server });

  wss.on("connection", async (socket) => {
    console.log("[WS] Client connected");
    // Send current unfinished orders on connect
    try {
      const result = await pool.query(
        `SELECT o.*, c.full_name as customer_name
           FROM "order" o
           LEFT JOIN app_user2 c ON o.customer_id = c.user_id
           WHERE o.order_status = 'In Progress'
           ORDER BY o.order_timestamp DESC`
      );
      socket.send(JSON.stringify({ type: "orders", data: result.rows }));
    } catch (err) {
      console.error("[WS] Failed to send initial orders:", err);
    }

    socket.on("close", () => console.log("[WS] Client disconnected"));
  });

  wss.on("error", (err) => console.error("[WS] Server error:", err));

  console.log("[WS] WebSocket server initialized");
  return wss;
}

export async function broadcastUnfinishedOrders() {
  if (!wss) return;
  try {
    const result = await pool.query(
      `SELECT o.*, c.full_name as customer_name
         FROM "order" o
         LEFT JOIN app_user2 c ON o.customer_id = c.user_id
         WHERE o.order_status = 'In Progress'
         ORDER BY o.order_timestamp DESC`
    );
    const payload = JSON.stringify({ type: "orders", data: result.rows });
    wss.clients.forEach((client) => {
      if (client.readyState === client.OPEN) client.send(payload);
    });
  } catch (err) {
    console.error("[WS] Failed to broadcast orders:", err);
  }
}

export default { initWebSocket, broadcastUnfinishedOrders };

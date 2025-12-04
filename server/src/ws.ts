import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import pool from "./db.js";

let wss: WebSocketServer | null = null;

export function initWebSocket(server: ReturnType<typeof createServer>) {
  if (wss) return wss;
  wss = new WebSocketServer({ server });

  wss.on("connection", async (socket: WebSocket) => {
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

      // Fetch items for each order
      const ordersWithItems = await Promise.all(
        result.rows.map(async (order: any) => {
          const itemsResult = await pool.query(
            `SELECT
              oc.id as combo_id,
              oc.combo_type_id,
              ct.name as combo_name,
              ci.menu_item_id,
              mi.name as item_name,
              mi.category as item_type,
              COUNT(*) as quantity
            FROM order_combo oc
            JOIN combo_type ct ON ct.id = oc.combo_type_id
            JOIN combo_item ci ON ci.combo_id = oc.id
            JOIN menu_item mi ON mi.id = ci.menu_item_id
            WHERE oc.order_id = $1
            GROUP BY oc.id, oc.combo_type_id, ct.name, ci.menu_item_id, mi.name, mi.category
            ORDER BY oc.id, mi.category`,
            [order.id]
          );

          const standaloneItemsResult = await pool.query(
            `SELECT
               oi.menu_item_id,
               mi.name as item_name,
               mi.category as item_type,
               SUM(oi.qty) as quantity
             FROM order_item oi
             JOIN menu_item mi ON mi.id = oi.menu_item_id
             WHERE oi.order_id = $1
             GROUP BY oi.menu_item_id, mi.name, mi.category
             ORDER BY mi.category, mi.name`,
            [order.id]
          );

          // Group items by combo
          const combos = itemsResult.rows.reduce((acc: any[], item: any) => {
            let combo = acc.find((c) => c.combo_id === item.combo_id);
            if (!combo) {
              combo = {
                combo_id: item.combo_id,
                combo_type_id: item.combo_type_id,
                combo_name: item.combo_name,
                items: [],
              };
              acc.push(combo);
            }
            combo.items.push({
              name: item.item_name,
              type: item.item_type,
              quantity: parseInt(item.quantity),
            });
            return acc;
          }, []);

          return {
            ...order,
            combos,
            items: standaloneItemsResult.rows.map((row) => ({
              name: row.item_name,
              type: row.item_type,
              quantity: parseInt(row.quantity, 10) || 0,
            })),
          };
        })
      );

      socket.send(JSON.stringify({ type: "orders", data: ordersWithItems }));

      // Also send recent orders for Manager Dashboard
      const recentResult = await pool.query(
        `SELECT o.*, c.full_name as customer_name
           FROM "order" o
           LEFT JOIN app_user2 c ON o.customer_id = c.user_id
           ORDER BY o.order_timestamp DESC
           LIMIT 50`
      );
      socket.send(
        JSON.stringify({ type: "recent_orders", data: recentResult.rows })
      );

      // Send inventory for Manager Dashboard
      const inventoryResult = await pool.query(
        `SELECT * FROM inventory ORDER BY id`
      );
      socket.send(
        JSON.stringify({ type: "inventory", data: inventoryResult.rows })
      );

      // Send employees for Manager Dashboard
      const employeesResult = await pool.query(
        `SELECT e.id, e.name, e.role FROM employee e
         WHERE e.active = TRUE
         ORDER BY e.id`
      );
      socket.send(
        JSON.stringify({ type: "employees", data: employeesResult.rows })
      );

      // Send kiosk status for Manager Dashboard
      const kioskResult = await pool.query(
        `SELECT id, name, location, status, last_ping, created_at, updated_at
         FROM kiosk
         ORDER BY id`
      );
      socket.send(JSON.stringify({ type: "kiosks", data: kioskResult.rows }));

      // Send kitchen status for Manager Dashboard and Kitchen Display
      const kitchenStatusResult = await pool.query(
        `SELECT id, status, last_ping, created_at, updated_at
         FROM kitchen_status
         WHERE id = 1`
      );
      if (kitchenStatusResult.rows.length > 0) {
        socket.send(
          JSON.stringify({
            type: "kitchen_status",
            data: kitchenStatusResult.rows[0],
          })
        );
      }
    } catch (err) {
      console.error("[WS] Failed to send initial data:", err);
    }

    socket.on("close", () => console.log("[WS] Client disconnected"));
  });

  wss.on("error", (err: Error) => console.error("[WS] Server error:", err));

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

    // Fetch items for each order
    const ordersWithItems = await Promise.all(
      result.rows.map(async (order: any) => {
        const itemsResult = await pool.query(
          `SELECT
            oc.id as combo_id,
            oc.combo_type_id,
            ct.name as combo_name,
            ci.menu_item_id,
            mi.name as item_name,
            mi.category as item_type,
            COUNT(*) as quantity
          FROM order_combo oc
          JOIN combo_type ct ON ct.id = oc.combo_type_id
          JOIN combo_item ci ON ci.combo_id = oc.id
          JOIN menu_item mi ON mi.id = ci.menu_item_id
          WHERE oc.order_id = $1
          GROUP BY oc.id, oc.combo_type_id, ct.name, ci.menu_item_id, mi.name, mi.category
          ORDER BY oc.id, mi.category`,
          [order.id]
        );

        const standaloneItemsResult = await pool.query(
          `SELECT
             oi.menu_item_id,
             mi.name as item_name,
             mi.category as item_type,
             SUM(oi.qty) as quantity
           FROM order_item oi
           JOIN menu_item mi ON mi.id = oi.menu_item_id
           WHERE oi.order_id = $1
           GROUP BY oi.menu_item_id, mi.name, mi.category
           ORDER BY mi.category, mi.name`,
          [order.id]
        );

        // Group items by combo
        const combos = itemsResult.rows.reduce((acc: any[], item: any) => {
          let combo = acc.find((c) => c.combo_id === item.combo_id);
          if (!combo) {
            combo = {
              combo_id: item.combo_id,
              combo_type_id: item.combo_type_id,
              combo_name: item.combo_name,
              items: [],
            };
            acc.push(combo);
          }
          combo.items.push({
            name: item.item_name,
            type: item.item_type,
            quantity: parseInt(item.quantity),
          });
          return acc;
        }, []);

        return {
          ...order,
          combos,
          items: standaloneItemsResult.rows.map((row) => ({
            name: row.item_name,
            type: row.item_type,
            quantity: parseInt(row.quantity, 10) || 0,
          })),
        };
      })
    );

    const payload = JSON.stringify({ type: "orders", data: ordersWithItems });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
  } catch (err) {
    console.error("[WS] Failed to broadcast orders:", err);
  }
}

// Broadcast kiosk status updates to all connected clients
export async function broadcastKioskStatus() {
  if (!wss) return;
  try {
    const result = await pool.query(
      `SELECT id, name, location, status, last_ping, created_at, updated_at
       FROM kiosk
       ORDER BY id`
    );

    const payload = JSON.stringify({ type: "kiosks", data: result.rows });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
    console.log("[WS] Broadcasted kiosk status to all clients");
  } catch (err) {
    console.error("[WS] Failed to broadcast kiosk status:", err);
  }
}

// Broadcast kitchen status updates to all connected clients
export async function broadcastKitchenStatus() {
  if (!wss) return;
  try {
    const result = await pool.query(
      `SELECT id, status, last_ping, created_at, updated_at
       FROM kitchen_status
       WHERE id = 1`
    );

    if (result.rows.length === 0) return;

    const payload = JSON.stringify({
      type: "kitchen_status",
      data: result.rows[0],
    });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
    console.log("[WS] Broadcasted kitchen status to all clients");
  } catch (err) {
    console.error("[WS] Failed to broadcast kitchen status:", err);
  }
}

// Broadcast inventory updates to all connected clients
export async function broadcastInventoryUpdate() {
  if (!wss) return;
  try {
    const result = await pool.query(`SELECT * FROM inventory ORDER BY id`);

    const payload = JSON.stringify({ type: "inventory", data: result.rows });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
    console.log("[WS] Broadcasted inventory update to all clients");
  } catch (err) {
    console.error("[WS] Failed to broadcast inventory:", err);
  }
}

// Broadcast employee updates to all connected clients
export async function broadcastEmployeeUpdate() {
  if (!wss) return;
  try {
    const result = await pool.query(
      `SELECT e.id, e.name, e.role FROM employee e
       WHERE e.active = TRUE
       ORDER BY e.id`
    );

    const payload = JSON.stringify({ type: "employees", data: result.rows });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
    console.log("[WS] Broadcasted employee update to all clients");
  } catch (err) {
    console.error("[WS] Failed to broadcast employees:", err);
  }
}

// Broadcast recent orders (all orders, not just unfinished) to all connected clients
export async function broadcastRecentOrders(limit: number = 50) {
  if (!wss) return;
  try {
    const result = await pool.query(
      `SELECT o.*, c.full_name as customer_name
         FROM "order" o
         LEFT JOIN app_user2 c ON o.customer_id = c.user_id
         ORDER BY o.order_timestamp DESC
         LIMIT $1`,
      [limit]
    );

    const payload = JSON.stringify({
      type: "recent_orders",
      data: result.rows,
    });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    });
    console.log("[WS] Broadcasted recent orders to all clients");
  } catch (err) {
    console.error("[WS] Failed to broadcast recent orders:", err);
  }
}

export default {
  initWebSocket,
  broadcastUnfinishedOrders,
  broadcastKioskStatus,
  broadcastKitchenStatus,
  broadcastInventoryUpdate,
  broadcastEmployeeUpdate,
  broadcastRecentOrders,
};

import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastUnfinishedOrders, broadcastRecentOrders } from "../ws.js";

const r = Router();

// Get all unfinished orders - Requires authentication (cook, manager, admin)
r.get(
  "/orders",
  requireAuth(["cook", "manager", "admin"]),
  async (req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [KITCHEN] Fetching unfinished orders`);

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

      console.log(`  Found ${ordersWithItems.length} unfinished orders`);
      res.json(ordersWithItems);
    } catch (error) {
      console.error(`  [ERROR] Failed to fetch orders:`, error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  }
);

// Complete an order - Requires authentication (cook, manager, admin)
r.patch(
  "/orders/:id/complete",
  requireAuth(["cook", "manager", "admin"]),
  async (req, res) => {
    const timestamp = new Date().toISOString();
    const { id } = req.params;
    console.log(`\n[${timestamp}] [KITCHEN] Completing order ${id}`);

    try {
      const result = await pool.query(
        `UPDATE "order"
       SET order_status = 'Completed'
       WHERE id = $1
       RETURNING id, order_status`,
        [id]
      );

      if (result.rows.length === 0) {
        console.log(`  Order ${id} not found`);
        return res.status(404).json({ error: "Order not found" });
      }

      console.log(`  [OK] Order ${id} marked as completed`);

      // Broadcast update to all connected kitchen displays and manager dashboard
      await broadcastUnfinishedOrders();
      await broadcastRecentOrders();

      res.json(result.rows[0]);
    } catch (error) {
      console.error(`  [ERROR] Failed to complete order:`, error);
      res.status(500).json({ error: "Failed to complete order" });
    }
  }
);

// Verify kitchen access - for checking if user can access kitchen display
r.get("/verify", requireAuth(["cook", "manager", "admin"]), (req, res) => {
  const timestamp = new Date().toISOString();
  const user = (req as any).user;
  console.log(
    `\n[${timestamp}] [KITCHEN] Access verified for user ${user.sub} (${user.role})`
  );

  res.json({
    authorized: true,
    user: {
      id: user.sub,
      name: user.name,
      role: user.role,
    },
  });
});

export default r;

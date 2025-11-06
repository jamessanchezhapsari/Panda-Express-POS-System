import express from "express";
import pool from "../db.js";
import {
  XReport,
  Inventory,
  RestockHistory,
  Employee,
  MenuItem,
  SalesByDay,
  SalesByItem,
} from "../types.js";

const router = express.Router();

// Get X-Report
router.get("/xreport/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get X-Report`);

  try {
    console.log(`  Querying hourly sales for current day...`);
    const result = await pool.query<XReport>(
      `SELECT
         EXTRACT(HOUR FROM order_timestamp AT TIME ZONE 'America/Chicago') AS hour,
         COUNT(*) AS orders,
         COALESCE(SUM(total_price), 0) AS revenue
       FROM "order"
       WHERE DATE(order_timestamp AT TIME ZONE 'America/Chicago') = DATE(CURRENT_TIMESTAMP AT TIME ZONE 'America/Chicago')
         AND order_timestamp <= CURRENT_TIMESTAMP
       GROUP BY EXTRACT(HOUR FROM order_timestamp AT TIME ZONE 'America/Chicago')
       ORDER BY hour`
    );

    console.log(`  [OK] Query successful`);
    console.log(`  Hours with sales: ${result.rows.length}`);

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching x-report:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch x-report" });
  }
});

// List inventory
router.get("/inventory/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get inventory`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<Inventory>(
      "SELECT id, name, quantity, unit, reorder_threshold, availability FROM inventory ORDER BY id;"
    );
    console.log(`  [OK] Query successful`);
    console.log(`  Inventory items found: ${result.rows.length}`);
    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching inventory:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

// List Restock History
router.get("/restockhistory/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get restock history`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<RestockHistory>(
      `SELECT ir.inventory_id, i.name, ir.quantity, i.unit, ir.restock_timestamp
       FROM inventory_restock ir
       JOIN inventory i ON i.id = ir.inventory_id
       ORDER BY ir.restock_timestamp DESC`
    );
    console.log(`  [OK] Query successful`);
    console.log(`  Restock history records: ${result.rows.length}`);
    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching restock history:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch restock history" });
  }
});

// Get Restock Report
router.get("/restockreport/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get restock report`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<RestockHistory>(
      `SELECT id, name, quantity, unit, reorder_threshold
       FROM inventory
       WHERE quantity <= reorder_threshold
       ORDER BY quantity ASC`
    );
    console.log(`  [OK] Query successful`);
    console.log(`  Items needing restock: ${result.rows.length}`);
    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching restock report:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch restock report" });
  }
});

// List Employees
router.get("/employees/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get employees`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<Employee>(
      `SELECT e.id, e.name, e.role FROM employee e
       WHERE e.active = TRUE
       ORDER BY e.id`
    );
    console.log(`  [OK] Query successful`);
    console.log(`  Active employees found: ${result.rows.length}`);
    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching employee list:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch employee list" });
  }
});

// Get sales by day
router.get("/sales/day/:startDate/:endDate/", async (req, res) => {
  try {
    const result = await pool.query<SalesByDay>(
      `
                SELECT
                    DATE(order_timestamp AT TIME ZONE 'America/Chicago') AS day,
                    SUM(total_price) AS revenue,
                    COUNT(*) AS orders
                FROM "order"
                WHERE order_timestamp AT TIME ZONE 'America/Chicago' >= $1::date
                    AND order_timestamp AT TIME ZONE 'America/Chicago' < ($2::date + INTERVAL '1 day')
                GROUP BY DATE(order_timestamp AT TIME ZONE 'America/Chicago')
                ORDER BY day
            `,
      [req.params.startDate, req.params.endDate]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching sales by day:", err);
    res.status(500).json({ error: "Failed to fetch sales by day" });
  }
});

// Get sales by item
router.get("/sales/item/:startTime/:endTime/", async (req, res) => {
  try {
    const result = await pool.query<SalesByItem>(
      `
                SELECT
                mi.id        AS item_id,
                mi.name      AS item_name,
                mi.category  AS category,
                COUNT(*)     AS qty_sold
                FROM payment       p
                JOIN order_combo   oc  ON oc.order_id  = p.order_id
                JOIN combo_item    ci  ON ci.combo_id  = oc.id
                JOIN menu_item     mi  ON mi.id        = ci.menu_item_id
                WHERE p.timestamp AT TIME ZONE 'America/Chicago' >= $1::timestamp
                AND p.timestamp AT TIME ZONE 'America/Chicago' <  ($2::timestamp)
                GROUP BY mi.id, mi.name, mi.category
                ORDER BY qty_sold DESC, item_name ASC
            `,
      [req.params.startTime, req.params.endTime]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching sales by item:", err);
    res.status(500).json({ error: "Failed to fetch sales by item" });
  }
});

// Update inventory availability
router.patch("/inventory/:id/availability", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Update inventory availability`);

  try {
    const { id } = req.params;
    const { availability } = req.body;

    console.log(`  Inventory ID: ${id}`);
    console.log(`  New availability: ${availability}`);

    if (typeof availability !== "boolean") {
      console.log(`  [FAIL] Invalid availability value`);
      return res.status(400).json({ error: "Availability must be a boolean" });
    }

    console.log(`  Updating database...`);
    const result = await pool.query<Inventory>(
      "UPDATE inventory SET availability = $1 WHERE id = $2 RETURNING *",
      [availability, id]
    );

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Inventory item not found`);
      return res.status(404).json({ error: "Inventory item not found" });
    }

    console.log(`  [SUCCESS] Inventory availability updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error updating inventory availability:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to update inventory availability" });
  }
});

// Update menu item availability
router.patch("/menu-item/:id/availability", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Update menu item availability`);

  try {
    const { id } = req.params;
    const { availability } = req.body;

    console.log(`  Menu Item ID: ${id}`);
    console.log(`  New availability: ${availability}`);

    if (typeof availability !== "boolean") {
      console.log(`  [FAIL] Invalid availability value`);
      return res.status(400).json({ error: "Availability must be a boolean" });
    }

    console.log(`  Updating database...`);
    const result = await pool.query<MenuItem>(
      "UPDATE menu_item SET availability = $1 WHERE id = $2 RETURNING *",
      [availability, id]
    );

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Menu item not found`);
      return res.status(404).json({ error: "Menu item not found" });
    }

    console.log(`  [SUCCESS] Menu item availability updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error updating menu item availability:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to update menu item availability" });
  }
});

export default router;

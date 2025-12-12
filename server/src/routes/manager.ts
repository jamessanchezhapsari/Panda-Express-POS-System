/**
 * @fileoverview Manager dashboard routes.
 * Provides reporting, employee management, and administrative functions.
 * All routes require manager or admin role.
 * @module routes/manager
 */

import express from "express";
import pool from "../db.js";
import {
  TopItems,
  XReport,
  Inventory,
  RestockHistory,
  Employee,
  MenuItem,
  SalesByDay,
  SalesByItem,
  ProductUse,
} from "../types.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastEmployeeUpdate, broadcastInventoryUpdate } from "../ws.js";

const router = express.Router();

// All manager routes require manager or admin role
router.use(requireAuth(["manager", "admin"]));

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Checks if a record with the given ID exists in the specified table.
 * @async
 * @param {string} table - Database table name.
 * @param {number} id - Record ID to check.
 * @returns {Promise<boolean>} True if record exists, false otherwise.
 */
async function idExists(table: string, id: number): Promise<boolean> {
  try {
    const result = await pool.query(
      "SELECT 1 FROM " + table + " WHERE id = $1",
      [id]
    );
    return result.rows.length === 1;
  } catch (err) {
    return false;
  }
}

/*
function nextId(table: string){
    // Generate random IDs to match the SQL generator format
    var id;

    switch (table) {
        case "employee":
            // 5-digit random ID for employees (10000-99998, excluding 99999 for admin)
            do {
                id = Math.floor(Math.random() * (99998 - 10000 + 1)) + 10000; // 10000 to 99998
            } while (id == 99999 || idExists(table, id));
            break;
        case "menu_item":
        case "inventory":
            // 4-digit random ID for menu items and inventory (1000-9999)
            do {
                id = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000; // 1000 to 9999
            } while (idExists(table, id));
            break;
        default:
            // Fallback to sequential for other tables
            try {
             const result = await pool.query(
                "SELECT 1 FROM " + table + " WHERE id = $1", [id]
              );
                return result.rows[0];
            }
    }
    return id;
} */

/**
 * GET /api/manager/productuse/:startTime/:endTime
 * Retrieves product usage report for the specified date range.
 * Shows inventory consumption and restock needs.
 *
 * @route GET /productuse/:startTime/:endTime
 * @param {string} req.params.startTime - Start date (YYYY-MM-DD).
 * @param {string} req.params.endTime - End date (YYYY-MM-DD).
 * @returns {Array} 200 - Array of product usage records.
 * @returns {Object} 500 - Failed to fetch product usage.
 */
router.get("/productuse/:startTime/:endTime/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get Product Usage`);

  try {
    console.log(`  Querying product usage for given timestamps...`);
    const result = await pool.query<ProductUse>(
      `SELECT
                mii.inventory_id AS id,
                inv.name         AS name,
                inv.category     AS category,
                inv.unit         AS unit,
                ROUND(SUM(mii.quantity), 2) AS quantity_used,
                ROUND(inv.quantity, 2)      AS quantity_left,
                CASE WHEN inv.quantity <= inv.reorder_threshold THEN 'YES' ELSE 'NO' END AS needs_restock
                FROM payment p
                JOIN order_combo oc ON oc.order_id = p.order_id
                JOIN combo_item ci  ON ci.combo_id = oc.id
                JOIN menu_item_ingredient mii ON mii.menu_item_id = ci.menu_item_id
                JOIN menu_item mi ON mi.id = mii.menu_item_id
                JOIN inventory inv ON inv.id = mii.inventory_id AND mii.unit = inv.unit
                WHERE DATE(p.timestamp AT TIME ZONE 'America/Chicago') >= $1::date
                AND DATE(p.timestamp AT TIME ZONE 'America/Chicago') <= $2::date
                -- Skip mismatched drink ingredients on non-drink menu items to avoid bogus links
                AND NOT (mi.category <> 'drink' AND inv.category = 'drink')
                GROUP BY mii.inventory_id, inv.name, inv.category, inv.unit, inv.quantity, inv.reorder_threshold
                ORDER BY category, name, unit`,
      [req.params.startTime, req.params.endTime]
    );

    console.log(`  [OK] Query successful`);

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching product usage:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch product usage" });
  }
});

/**
 * GET /api/manager/topitems/:startTime/:endTime
 * Retrieves top-selling items for the specified date range.
 * Limited to 50 items, sorted by quantity sold.
 *
 * @route GET /topitems/:startTime/:endTime
 * @param {string} req.params.startTime - Start date (YYYY-MM-DD).
 * @param {string} req.params.endTime - End date (YYYY-MM-DD).
 * @returns {Array} 200 - Array of top items with name and quantity.
 * @returns {Object} 500 - Failed to fetch top items.
 */
router.get("/topitems/:startTime/:endTime/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get Top Items`);

  try {
    console.log(`  Querying top items for given timestamps...`);
    const result = await pool.query<TopItems>(
      `SELECT mi.name, COUNT(*) AS quantity
                FROM order_combo oc
                JOIN "order" o ON o.id = oc.order_id
                JOIN combo_item ci ON ci.combo_id = oc.id
                JOIN menu_item mi ON mi.id = ci.menu_item_id
                WHERE DATE(o.order_timestamp AT TIME ZONE 'America/Chicago') >= $1::date
                  AND DATE(o.order_timestamp AT TIME ZONE 'America/Chicago') <= $2::date
                GROUP BY mi.name
                ORDER BY quantity DESC, mi.name
                LIMIT 50`,
      [req.params.startTime, req.params.endTime]
    );

    console.log(`  [OK] Query successful`);

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching top items:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch top items" });
  }
});

/**
 * GET /api/manager/xreport
 * Generates an X-Report showing hourly sales summary for the current day.
 * Does NOT archive orders (use Z-Report for end-of-day).
 *
 * @route GET /xreport
 * @returns {Array} 200 - Array of hourly summaries with hour, orders, revenue.
 * @returns {Object} 500 - Failed to fetch X-Report.
 */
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

/** @type {boolean} Flag to enable/disable Z-Report order archival */
var ENABLE_Z_REPORT_RESET = true;

/**
 * GET /api/manager/zreport
 * Generates a Z-Report showing complete daily sales summary.
 * Archives today's orders by moving timestamps back by 1 day.
 * Hour 999 represents the daily total.
 *
 * @route GET /zreport
 * @returns {Array} 200 - Array of hourly summaries plus daily total.
 * @returns {Object} 500 - Failed to fetch Z-Report.
 */
router.get("/zreport/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get Z-Report`);

  try {
    const checkSQL = await pool.query(
      `SELECT MAX(order_timestamp) AS last_order
                FROM "order"
                WHERE DATE(order_timestamp AT TIME ZONE 'America/Chicago') = DATE(CURRENT_TIMESTAMP AT TIME ZONE 'America/Chicago')`
    );

    if (checkSQL.rows.length == 0 || !checkSQL.rows[0].last_order) {
      console.log(`  [OK] No orders today - returning empty result`);
      return res.json([]);
    }

    console.log(`  Querying Z-Report... `);
    const result = await pool.query<XReport>(
      `SELECT
                    EXTRACT(HOUR FROM order_timestamp AT TIME ZONE 'America/Chicago') AS hour,
                    COUNT(*) AS orders,
                    COALESCE(SUM(total_price), 0) AS revenue
                FROM "order"
                WHERE DATE(order_timestamp AT TIME ZONE 'America/Chicago') = DATE(CURRENT_TIMESTAMP AT TIME ZONE 'America/Chicago')
                GROUP BY EXTRACT(HOUR FROM order_timestamp AT TIME ZONE 'America/Chicago')

                UNION ALL

                SELECT
                    999 AS hour,
                    COUNT(*) AS orders,
                    COALESCE(SUM(total_price), 0) AS revenue
                FROM "order"
                WHERE DATE(order_timestamp AT TIME ZONE 'America/Chicago') = DATE(CURRENT_TIMESTAMP AT TIME ZONE 'America/Chicago')

                ORDER BY hour`
    );

    console.log(`  [OK] Query successful`);

    if (ENABLE_Z_REPORT_RESET) {
      console.log(
        `  [RESET] Archiving today's orders - moving timestamps back by 1 day`
      );
      const archiveSQL = await pool.query(`
        UPDATE "order"
                    SET order_timestamp = order_timestamp - INTERVAL '1 day'
                    WHERE DATE(order_timestamp AT TIME ZONE 'America/Chicago') = DATE(CURRENT_TIMESTAMP AT TIME ZONE 'America/Chicago')
        `);
      console.log(`  [RESET] ${archiveSQL.rowCount} orders archived`);
    }

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching z-report:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch z-report" });
  }
});


// List Cash Order Total per employee for their shift
router.get("/cashtotals/", async (req, res) => {

  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get Cash Totals`);

  try {
    console.log(`  Querying hourly sales for current day...`);
    const result = await pool.query<XReport>(
      `SELECT
          e.id AS id,
          e.name AS name,
          SUM(p.amount) AS total_cash_received
      FROM payment p
      INNER JOIN "order" o
          ON p.order_id = o.id
      INNER JOIN employee e
          ON o.employee_id = e.id
      WHERE p.payment_type = 'cash'
        AND DATE(p.timestamp AT TIME ZONE 'America/Chicago') = DATE(CURRENT_TIMESTAMP AT TIME ZONE 'America/Chicago')
        AND e.id IS NOT NULL
      GROUP BY e.id
      ORDER BY e.id ASC;`
    );

    console.log(`  [OK] Query successful`);

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching cash totals:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to cash totals" });
  }


});



// List Restock History
/**
 * GET /api/manager/restockhistory
 * Retrieves complete restock history with item names.
 *
 * @route GET /restockhistory
 * @returns {Array} 200 - Array of restock records.
 * @returns {Object} 500 - Failed to fetch history.
 */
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

/**
 * GET /api/manager/restockreport
 * Retrieves items that need restocking (quantity <= reorder_threshold).
 *
 * @route GET /restockreport
 * @returns {Array} 200 - Array of items needing restock.
 * @returns {Object} 500 - Failed to fetch report.
 */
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

/**
 * GET /api/manager/employees
 * Retrieves all active employees.
 *
 * @route GET /employees
 * @returns {Array} 200 - Array of employee objects with id, name, role.
 * @returns {Object} 500 - Failed to fetch employees.
 */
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

/**
 * GET /api/manager/employees/:id
 * Retrieves a single active employee by ID.
 *
 * @route GET /employees/:id
 * @param {string} req.params.id - Employee ID.
 * @returns {Object} 200 - Employee object.
 * @returns {Object} 404 - Employee not found.
 * @returns {Object} 500 - Failed to fetch employee.
 */
router.get("/employees/:id", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Get employee by ID`);

  try {
    const { id } = req.params;
    console.log(`  Employee ID: ${id}`);

    const result = await pool.query<Employee>(
      `SELECT e.id, e.name, e.role FROM employee e
       WHERE e.id = $1 AND e.active = TRUE`,
      [id]
    );

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Employee not found`);
      return res.status(404).json({ error: "Employee not found" });
    }

    console.log(`  [OK] Employee found: ${result.rows[0].name}`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error fetching employee:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch employee" });
  }
});

/**
 * PUT /api/manager/employee/:id
 * Updates an employee's information. PIN is optional.
 *
 * @route PUT /employee/:id
 * @param {string} req.params.id - Employee ID.
 * @param {Object} req.body - Update data.
 * @param {string} req.body.name - Employee name.
 * @param {string} req.body.role - Employee role.
 * @param {string} [req.body.pin] - New 6-digit PIN (optional).
 * @returns {Object} 200 - Updated employee.
 * @returns {Object} 400 - Missing name or role, invalid PIN, or PIN in use.
 * @returns {Object} 404 - Employee not found.
 * @returns {Object} 500 - Failed to update.
 */
router.put("/employee/:id", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Full update employee`);

  try {
    const { id } = req.params;
    const { name, role, pin } = req.body;

    // Check if employee exists
    const existing = await pool.query(
      `SELECT * FROM employee WHERE id = $1 AND active = TRUE`,
      [id]
    );

    if (existing.rowCount === 0) {
      return res.status(404).json({ error: "Employee not found" });
    }

    if (!name || !role) {
      return res.status(400).json({ error: "Name and role are required" });
    }

    console.log(`  Updating employee ${id}`);
    console.log(`  New name: ${name}`);
    console.log(`  New role: ${role}`);
    console.log(`  New PIN? ${pin ? "Yes" : "No"}`);

    let query;
    let params;

    if (pin && pin.trim() !== "") {
      // Validate PIN format
      if (!/^\d{6}$/.test(pin)) {
        console.log(`  [FAIL] Invalid PIN format`);
        return res.status(400).json({ error: "PIN must be exactly 6 digits" });
      }

      // Check if PIN is already in use by another employee
      const existingPin = await pool.query(
        "SELECT id FROM employee WHERE pin = $1 AND id != $2 AND active = TRUE",
        [pin, id]
      );
      if (existingPin.rows.length > 0) {
        console.log(`  [FAIL] PIN already in use`);
        return res.status(400).json({ error: "PIN is already in use by another employee" });
      }

      // update name, role, *and* pin
      query = `
        UPDATE employee
        SET name = $1, role = $2, pin = $3
        WHERE id = $4
        RETURNING *;
      `;
      params = [name, role, pin, id];
    } else {
      // update name + role only bc no new pin provided
      query = `
        UPDATE employee
        SET name = $1, role = $2
        WHERE id = $3
        RETURNING *;
      `;
      params = [name, role, id];
    }

    const result = await pool.query(query, params);

    broadcastEmployeeUpdate();

    console.log(`  [SUCCESS] Employee updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error updating employee:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to update employee" });
  }
});

/**
 * GET /api/manager/sales/day/:startDate/:endDate
 * Retrieves daily sales summary for the specified date range.
 *
 * @route GET /sales/day/:startDate/:endDate
 * @param {string} req.params.startDate - Start date (YYYY-MM-DD).
 * @param {string} req.params.endDate - End date (YYYY-MM-DD).
 * @returns {Array} 200 - Array of daily summaries with day, revenue, orders.
 * @returns {Object} 500 - Failed to fetch sales.
 */
router.get("/sales/day/:startDate/:endDate/", async (req, res) => {
  try {
    const result = await pool.query<SalesByDay>(
      `
                SELECT
                    DATE(order_timestamp AT TIME ZONE 'America/Chicago') AS day,
                    SUM(total_price) AS revenue,
                    COUNT(*) AS orders
                FROM "order"
                WHERE DATE(order_timestamp AT TIME ZONE 'America/Chicago') >= $1::date
                    AND DATE(order_timestamp AT TIME ZONE 'America/Chicago') <= $2::date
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

/**
 * GET /api/manager/sales/item/:startTime/:endTime
 * Retrieves sales breakdown by menu item for the specified date range.
 *
 * @route GET /sales/item/:startTime/:endTime
 * @param {string} req.params.startTime - Start date (YYYY-MM-DD).
 * @param {string} req.params.endTime - End date (YYYY-MM-DD).
 * @returns {Array} 200 - Array of item sales with item_id, item_name, category, qty_sold.
 * @returns {Object} 500 - Failed to fetch sales.
 */
router.get("/sales/item/:startTime/:endTime/", async (req, res) => {
  try {
    const result = await pool.query<SalesByItem>(
      `
                SELECT
                mi.id        AS item_id,
                mi.name      AS item_name,
                mi.category  AS category,
                COUNT(*)     AS qty_sold,
                SUM(mi.price)::float AS revenue
                FROM payment       p
                JOIN order_combo   oc  ON oc.order_id  = p.order_id
                JOIN combo_item    ci  ON ci.combo_id  = oc.id
                JOIN menu_item     mi  ON mi.id        = ci.menu_item_id
                WHERE DATE(p.timestamp AT TIME ZONE 'America/Chicago') >= $1::date
                AND DATE(p.timestamp AT TIME ZONE 'America/Chicago') <= $2::date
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

// Realized some of the functions i added were redundant from other files
/*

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


router.post("/inventory/insert", async (req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [MANAGER] Insert new inventory item`);

    try {
    const { name, quantity, category, unit, end_date } = req.body;

    console.log(`  Updating database...`);
    const result = await pool.query<MenuItem>(
      "INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ($1, $2, $3, $4, $5, $6)",
      [id, name, category, price, true, start_date, end_date]
    );

    console.log(`  [SUCCESS] Menu item created successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error creating menu item:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to create menu item" });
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

// Update inventory availability
router.patch("/inventory/:id/quantity", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Update inventory quantity`);

  try {
    const { id } = req.params;
    const { quantity } = req.body;

    console.log(`  Inventory ID: ${id}`);
    console.log(`  New quantity: ${quantity}`);

    if (typeof quantity !== "number") {
      console.log(`  [FAIL] Invalid quantity value`);
      return res.status(400).json({ error: "Quantity must be a number" });
    }

    console.log(`  Updating database...`);
    const result = await pool.query<Inventory>(
      "UPDATE inventory SET quantity = ? WHERE id = ?",
      [quantity, id]
    );

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Inventory item not found`);
      return res.status(404).json({ error: "Inventory item not found" });
    }

    console.log(`  [SUCCESS] Inventory quantity updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error updating inventory quantity:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to update inventory quantity" });
  }
});



router.post("/menu-item/insert", async (req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [MANAGER] Insert new menu item`);

    try {
    const { name, category, price, start_date, end_date } = req.body;

    console.log(`  Updating database...`);
    const result = await pool.query<MenuItem>(
      "INSERT INTO menu_item (id, name, category, price, availability, start_date, end_date) VALUES ($1, $2, $3, $4, $5, $6)",
      [name, category, price, true, start_date, end_date]
    );

    console.log(`  [SUCCESS] Menu item created successfully`);
  } catch (err) {
    console.error(`  [ERROR] Error creating menu item:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to create menu item" });
  }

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





// Update menu item price
router.patch("/menu-item/:id/price", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Update menu item price`);

  try {
    const { id } = req.params;
    const { price } = req.body;

    console.log(`  Menu Item ID: ${id}`);
    console.log(`  New price: ${price}`);

    if (typeof price !== "number") {
      console.log(`  [FAIL] Invalid price value`);
      return res.status(400).json({ error: "Price must be a number" });
    }

    console.log(`  Updating database...`);
    const result = await pool.query<MenuItem>(
      "UPDATE menu_item SET price = ? WHERE id = ?",
      [price, id]
    );

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Menu item not found`);
      return res.status(404).json({ error: "Menu item not found" });
    }

    console.log(`  [SUCCESS] Menu item price updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error updating menu item price:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to update menu item price" });
  }
});
*/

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

    // Broadcast inventory update to all connected clients
    broadcastInventoryUpdate();

    console.log(`  [SUCCESS] Inventory availability updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error updating inventory availability:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to update inventory availability" });
  }
});

/**
 * POST /api/manager/employee/insert
 * Creates a new employee with a 6-digit PIN.
 *
 * @route POST /employee/insert
 * @param {Object} req.body - Employee data.
 * @param {string} req.body.name - Employee name.
 * @param {string} req.body.role - Employee role.
 * @param {string} req.body.pin - 6-digit numeric PIN.
 * @returns {Object} 200 - Created employee.
 * @returns {Object} 400 - Invalid PIN format or PIN already in use.
 * @returns {Object} 500 - Failed to create employee.
 */
router.post("/employee/insert", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Insert new employee`);

  try {
    const { name, role, pin } = req.body;

    // Validate PIN format
    if (!pin || !/^\d{6}$/.test(pin)) {
      console.log(`  [FAIL] Invalid PIN format`);
      return res.status(400).json({ error: "PIN must be exactly 6 digits" });
    }

    // Check if PIN is already in use
    const existingPin = await pool.query(
      "SELECT id FROM employee WHERE pin = $1 AND active = TRUE",
      [pin]
    );
    if (existingPin.rows.length > 0) {
      console.log(`  [FAIL] PIN already in use`);
      return res.status(400).json({ error: "PIN is already in use by another employee" });
    }

    console.log(`  Inserting employee with PIN...`);
    const result = await pool.query<Employee>(
      "INSERT INTO employee (name, role, pin) VALUES ($1, $2, $3) RETURNING *",
      [name, role, pin]
    );

    // Broadcast employee update to all connected clients
    broadcastEmployeeUpdate();

    console.log(`  [SUCCESS] Employee created successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error creating employee:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to create employee" });
  }
});

/**
 * DELETE /api/manager/employee/:id/delete
 * Soft-deletes an employee by setting active=false.
 * Prevents self-deletion.
 *
 * @route DELETE /employee/:id/delete
 * @param {string} req.params.id - Employee ID to delete.
 * @param {Object} req.body - Request body.
 * @param {number} req.body.currId - Current user's ID (to prevent self-deletion).
 * @returns {Object} 200 - Success confirmation.
 * @returns {Object} 400 - Cannot delete yourself.
 * @returns {Object} 404 - Employee not found.
 * @returns {Object} 500 - Failed to delete.
 */
router.delete("/employee/:id/delete", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MANAGER] Delete employee`);

  try {
    const { id } = req.params;
    const { currId } = req.body;

    console.log(`  Delete employee ID: ${id}`);
    console.log(`  Current user ID: ${currId}`);

    if (id == currId) {
      console.log(`  [FAIL] Cannot delete yourself`);
      return res
        .status(400)
        .json({ error: "Can't delete yourself in same session" });
    }

    console.log(`  Updating database...`);
    const result = await pool.query<Employee>(
      "UPDATE employee SET active = FALSE WHERE id = $1",
      [id]
    );

    // No rows updated → ID does not exist
    if (result.rowCount === 0) {
      console.log(`  [FAIL] Employee with ID ${id} does not exist`);
      return res.status(404).json({ error: "Employee not found" });
    }

    // Broadcast employee update to all connected clients
    broadcastEmployeeUpdate();

    console.log(`  [SUCCESS] Employee deleted successfully`);
    res.json({ success: true, message: "Employee deleted successfully" });
  } catch (err) {
    console.error(`  [ERROR] Error deleting employee:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to delete employee" });
  }
});

export default router;

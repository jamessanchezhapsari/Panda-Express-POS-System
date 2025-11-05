import express from "express";
import pool from "../db.js";
import { Order } from "../types.js";

const router = express.Router();

// Create a new order
router.post("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Create new order`);

  const client = await pool.connect();
  console.log(`  [OK] Database client acquired`);

  try {
    const { employeeId, orderType, totalPrice, orderStatus, combos } = req.body;

    console.log(`  Order details:`);
    console.log(`    Employee ID: ${employeeId}`);
    console.log(`    Order Type: ${orderType}`);
    console.log(`    Total Price: $${totalPrice}`);
    console.log(`    Status: ${orderStatus}`);
    console.log(`    Combos: ${combos ? combos.length : 0} items`);

    if (combos && combos.length > 0) {
      console.log(`  Combo details:`);
      combos.forEach((combo: any, idx: number) => {
        console.log(
          `    [${idx + 1}] Type ID: ${combo.comboTypeId}, Price: $${
            combo.price
          }, Qty: ${combo.quantity}`
        );
      });
    }

    if (!orderType || !totalPrice || !orderStatus) {
      console.log(`  [FAIL] Missing required fields`);
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Start transaction
    console.log(`  Starting transaction...`);
    await client.query("BEGIN");
    console.log(`  [OK] Transaction started`);

    // Insert order
    console.log(`  Inserting order record...`);
    const orderResult = await client.query<Order>(
      `INSERT INTO "order" (employee_id, order_type, total_price, order_status, order_timestamp)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP(0))
       RETURNING *`,
      [employeeId, orderType, totalPrice, orderStatus]
    );

    const orderId = orderResult.rows[0].id;
    console.log(`  [OK] Order created with ID: ${orderId}`);

    // Insert combo items if any exist
    if (combos && Array.isArray(combos) && combos.length > 0) {
      console.log(`  Inserting combo items...`);
      let comboCount = 0;

      for (const combo of combos) {
        // Insert each combo (considering quantity)
        for (let i = 0; i < combo.quantity; i++) {
          await client.query(
            `INSERT INTO order_combo (order_id, combo_type_id, price)
             VALUES ($1, $2, $3)`,
            [orderId, combo.comboTypeId, combo.price]
          );
          comboCount++;
        }
      }
      console.log(`  [OK] Inserted ${comboCount} combo records`);
    }

    // Commit transaction
    console.log(`  Committing transaction...`);
    await client.query("COMMIT");
    console.log(`  [OK] Transaction committed`);
    console.log(`  [SUCCESS] Order creation successful`);

    res.status(201).json(orderResult.rows[0]);
  } catch (error) {
    // Rollback on error
    console.log(`  [WARN] Error occurred, rolling back transaction...`);
    await client.query("ROLLBACK");
    console.log(`  [OK] Transaction rolled back`);
    console.error(`  [ERROR] Error creating order:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to create order" });
  } finally {
    client.release();
    console.log(`  [OK] Database client released`);
  }
});

// Get order by ID
router.get("/:id", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Get order by ID`);

  try {
    const { id } = req.params;
    console.log(`  Order ID: ${id}`);
    console.log(`  Querying database...`);

    const result = await pool.query<Order>(
      `SELECT * FROM "order" WHERE id = $1`,
      [id]
    );

    console.log(`  [OK] Query successful`);
    console.log(`  Rows found: ${result.rows.length}`);

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Order not found`);
      return res.status(404).json({ error: "Order not found" });
    }

    const order = result.rows[0];
    console.log(`  [OK] Returning order:`);
    console.log(`    Type: ${order.order_type}`);
    console.log(`    Status: ${order.order_status}`);
    console.log(`    Total: $${order.total_price}`);

    res.json(order);
  } catch (error) {
    console.error(`  [ERROR] Error fetching order:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

// Get X most recent orders
router.get("/recent/:limit", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Get recent orders`);

  try {
    const limit = parseInt(req.params.limit);
    console.log(`  Limit: ${limit}`);

    if (isNaN(limit) || limit <= 0) {
      console.log(`  [FAIL] Invalid limit parameter`);
      return res.status(400).json({ error: "Invalid limit parameter" });
    }

    console.log(`  Querying database...`);
    const result = await pool.query<Order>(
      `SELECT * FROM "order"
             ORDER BY order_timestamp DESC
             LIMIT $1`,
      [limit]
    );

    console.log(`  [OK] Query successful`);
    console.log(`  Orders found: ${result.rows.length}`);

    res.json(result.rows);
  } catch (error) {
    console.error(`  [ERROR] Error fetching recent orders:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch recent orders" });
  }
});

export default router;

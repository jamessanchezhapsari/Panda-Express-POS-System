import express from "express";
import pool from "../db.js";
import { Order } from "../types.js";

const router = express.Router();

// Create a new order
router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    const { employeeId, orderType, totalPrice, orderStatus, combos } = req.body;

    if (!orderType || !totalPrice || !orderStatus) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Start transaction
    await client.query("BEGIN");

    // Insert order
    const orderResult = await client.query<Order>(
      `INSERT INTO "order" (employee_id, order_type, total_price, order_status, order_timestamp)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP(0))
       RETURNING *`,
      [employeeId, orderType, totalPrice, orderStatus]
    );

    const orderId = orderResult.rows[0].id;

    // Insert combo items if any exist
    if (combos && Array.isArray(combos) && combos.length > 0) {
      for (const combo of combos) {
        // Insert each combo (considering quantity)
        for (let i = 0; i < combo.quantity; i++) {
          await client.query(
            `INSERT INTO order_combo (order_id, combo_type_id, price)
             VALUES ($1, $2, $3)`,
            [orderId, combo.comboTypeId, combo.price]
          );
        }
      }
    }

    // Commit transaction
    await client.query("COMMIT");

    res.status(201).json(orderResult.rows[0]);
  } catch (error) {
    // Rollback on error
    await client.query("ROLLBACK");
    console.error("Error creating order:", error);
    res.status(500).json({ error: "Failed to create order" });
  } finally {
    client.release();
  }
});

// Get order by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query<Order>(
      `SELECT * FROM "order" WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

// Get X most recent orders
router.get("/recent/:limit", async (req, res) => {
  try {
    const limit = parseInt(req.params.limit);

    const result = await pool.query<Order>(
      `SELECT * FROM "order"
             ORDER BY order_timestamp DESC
             LIMIT $1`,
      [limit]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching recent orders:", error);
    res.status(500).json({ error: "Failed to fetch recent orders" });
  }
});

export default router;

import express from 'express';
import pool from '../db';
import { Order } from "../types";
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Create a new order
router.post("/", requireAuth(), async (req, res) => {
  const client = await pool.connect();
  try {
    const { employee_id, order } = req.body;

    if (!employee_id || !order || !order.items || !order.payment) {
      return res
        .status(400)
        .json({ error: "Missing required fields: employee_id, order.items, or order.payment" });
    }

    await client.query("BEGIN");

    let totalPrice = 0; 

    // 1. Create the order
    const orderRes = await client.query(
      `INSERT INTO "order" (employee_id, order_type, total_price, order_status, order_timestamp)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP(0))
       RETURNING id`,
      [employee_id, 1, 0, "pending"] // mark as pending until everything goes thru
    );
    const orderId = orderRes.rows[0].id;

    // 2. Loop through combos / a la carte items
    for (const combo of order.items) {
      const { combo_type_id, combo_items } = combo;
      if (!combo_items || combo_items.length === 0) {
        throw new Error("Combo has no items");
      }

      let comboPrice = 0;

      // For normal combos, start with base price
      if (combo_type_id !== 5) {
        const comboTypeRes = await client.query(
          `SELECT base_price FROM combo_type WHERE id = $1`,
          [combo_type_id]
        );
        comboPrice = parseFloat(comboTypeRes.rows[0]?.base_price ?? 0);
      } else {
        // For a la carte, sum up each item's menu_item.price * quantity
        for (const item of combo_items) {
          const priceRes = await client.query(
            `SELECT price FROM menu_item WHERE id = $1`,
            [item.menu_item_id]
          );
          const price = parseFloat(priceRes.rows[0]?.price ?? 0);
          comboPrice += price * (item.quantity ?? 1);
        }
      }

      totalPrice += comboPrice;

      // 3. Insert into order_combo
      const comboInsert = await client.query(
        `INSERT INTO order_combo (order_id, combo_type_id, price)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [orderId, combo_type_id, comboPrice]
      );
      const comboId = comboInsert.rows[0].id;

      // 4. Insert combo items + update inventory
      for (const item of combo_items) {
        const { menu_item_id, quantity } = item;

        // Fetch category for this menu item
        const menuItemRes = await client.query(
          `SELECT category FROM menu_item WHERE id = $1`,
          [menu_item_id]
        );
        const itemType = menuItemRes.rows[0]?.category ?? "item";

        // Insert combo item with correct category
        for(let i=0; i < quantity; i++){
            await client.query(
            `INSERT INTO combo_item (id, combo_id, menu_item_id, item_type)
            VALUES (DEFAULT, $1, $2, $3)`,
            [comboId, menu_item_id, itemType]
            );
        }

        // Get ingredient list for this menu item
        const ingredients = await client.query(
          `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
          [menu_item_id]
        );

        // 5. Validate stock availability
        // Error if insufficient ingredients
        for (const ing of ingredients.rows) {
          const inv = await client.query(
            `SELECT quantity FROM inventory WHERE id = $1`,
            [ing.inventory_id]
          );
          const availableQty = parseFloat(inv.rows[0].quantity);
          const requiredQty = parseFloat(ing.quantity) * quantity;

          if (availableQty < requiredQty) {
            throw new Error(
              `Insufficient stock for inventory_id ${ing.inventory_id} (needed ${requiredQty}, have ${availableQty})`
            );
          }

          // Subtract inventory
          await client.query(
            `UPDATE inventory
             SET quantity = quantity - $1
             WHERE id = $2`,
            [requiredQty, ing.inventory_id]
          );
        }
      }
    }

    // 6. Update order with total price
    await client.query(
        `UPDATE "order"
         SET total_price = $1
         WHERE id = $2`,
        [totalPrice, orderId]
    )

    // 7. Insert payment record
    await client.query(
      `INSERT INTO payment (id, order_id, payment_type, amount, timestamp)
       VALUES (DEFAULT, $1, $2, $3, CURRENT_TIMESTAMP(0))`,
      [orderId, order.payment.method, totalPrice]
    );

    // 8. Mark order as completed
    await client.query(
      `UPDATE "order"
       SET order_status = 'completed'
       WHERE id = $1`,
      [orderId]
    );

    await client.query("COMMIT");
    res.status(201).json({ success: true, order_id: orderId });
  } 
  catch (err: any) {
    await client.query("ROLLBACK");
    console.error("Error creating order:", err);
    res.status(500).json({ error: err.message || "Failed to create order" });
  } 
  finally {
    client.release();
  }
});


// Get order by ID
router.get('/:id', requireAuth(), async (req, res) => {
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
router.get('/recent/:limit', requireAuth(), async (req, res) => {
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
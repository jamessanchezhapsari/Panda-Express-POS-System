import express from "express";
import pool from "../db.js";
import { Order } from "../types.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastUnfinishedOrders } from "../ws.js";

const router = express.Router();

// Create a new order - No auth required since employee_id is provided in body
router.post("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Create new order`);

  const client = await pool.connect();
  console.log(`  [OK] Database client acquired`);

  try {
    const { employee_id, order } = req.body;

    console.log(`  Order details:`);
    console.log(`    Employee ID: ${employee_id}`);

    if (!employee_id || !order || !order.items || !order.payment) {
      console.log(`  [FAIL] Missing required fields`);
      return res.status(400).json({
        error:
          "Missing required fields: employee_id, order.items, or order.payment",
      });
    }

    // Start transaction
    console.log(`  Starting transaction...`);
    await client.query("BEGIN");
    console.log(`  [OK] Transaction started`);

    let totalPrice = 0;

    // 1. Create the order
    console.log(`  Inserting order record...`);
    const orderRes = await client.query(
      `INSERT INTO "order" (employee_id, order_type, total_price, order_status, order_timestamp)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP(0))
       RETURNING id`,
      [employee_id, 1, 0, "In Progress"]
    );
    const orderId = orderRes.rows[0].id;
    console.log(`  [OK] Order created with ID: ${orderId}`);

    // 2. Loop through combos / a la carte items
    console.log(`  Processing order items...`);
    for (const combo of order.items) {
      const { combo_type_id, combo_items } = combo;

      console.log(`  Processing combo with combo_type_id: ${combo_type_id}`);

      if (!combo_items || combo_items.length === 0) {
        throw new Error("Combo has no items");
      }

      let comboPrice = 0;

      // Verify combo_type_id exists
      const comboTypeCheck = await client.query(
        `SELECT id FROM combo_type WHERE id = $1`,
        [combo_type_id]
      );

      if (comboTypeCheck.rows.length === 0) {
        throw new Error(
          `Invalid combo_type_id: ${combo_type_id}. This combo type does not exist in the database.`
        );
      }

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
        for (let i = 0; i < quantity; i++) {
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
    );

    // 7. Insert payment record
    await client.query(
      `INSERT INTO payment (id, order_id, payment_type, amount, timestamp)
       VALUES (DEFAULT, $1, $2, $3, CURRENT_TIMESTAMP(0))`,
      [orderId, order.payment.method, totalPrice]
    );

    // Commit transaction
    console.log(`  Committing transaction...`);
    await client.query("COMMIT");
    console.log(`  [OK] Transaction committed`);
    console.log(`  [SUCCESS] Order creation successful`);

    res.status(201).json({ success: true, order_id: orderId });

    // Notify connected kitchen displays
    broadcastUnfinishedOrders().catch((e) =>
      console.error("[WS] Broadcast error:", e)
    );
  } catch (error: any) {
    console.log(`  [WARN] Error occurred, rolling back transaction...`);
    await client.query("ROLLBACK");
    console.log(`  [OK] Transaction rolled back`);
    console.error(`  [ERROR] Error creating order:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: error.message || "Failed to create order" });
  } finally {
    client.release();
    console.log(`  [OK] Database client released`);
  }
});

// Edit an existing order - restricted to authenticated users (cashier/manager)
router.put("/:id", requireAuth(), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Edit order`);

  const client = await pool.connect();
  console.log(`  [OK] Database client acquired`);

  try {
    const { id } = req.params;
    const { employee_id, order } = req.body;

    if (!order || !order.items || !order.payment) {
      console.log(`  [FAIL] Missing required fields in request body`);
      return res.status(400).json({
        error: "Missing required fields: order.items or order.payment",
      });
    }

    console.log(`  Target order ID: ${id}`);
    console.log(`  Requesting employee: ${employee_id ?? "N/A"}`);

    // Validate order exists and is editable
    const existingOrderRes = await client.query(
      `SELECT id, order_status FROM "order" WHERE id = $1`,
      [id]
    );

    if (existingOrderRes.rows.length === 0) {
      console.log(`  [FAIL] Order not found`);
      return res.status(404).json({ error: "Order not found" });
    }

    const existingOrder = existingOrderRes.rows[0];
    if (existingOrder.order_status !== "In Progress") {
      console.log(
        `  [FAIL] Order status is '${existingOrder.order_status}', not editable`
      );
      return res
        .status(400)
        .json({ error: "Only 'In Progress' orders can be edited" });
    }

    // Start transaction
    console.log(`  Starting transaction...`);
    await client.query("BEGIN");
    console.log(`  [OK] Transaction started`);

    // 1) Reverse inventory for existing items
    console.log(`  Reversing inventory for existing order items...`);

    // Gather all menu items (combo_item)
    const existingComboItems = await client.query(
      `SELECT ci.menu_item_id, COUNT(*) as quantity
         FROM order_combo oc
         JOIN combo_item ci ON ci.combo_id = oc.id
        WHERE oc.order_id = $1
        GROUP BY ci.menu_item_id`,
      [id]
    );

    for (const row of existingComboItems.rows) {
      const menuItemId = row.menu_item_id;
      const qty = parseInt(row.quantity, 10) || 0;

      const ingredients = await client.query(
        `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
        [menuItemId]
      );

      for (const ing of ingredients.rows) {
        const requiredQty = parseFloat(ing.quantity) * qty;
        await client.query(
          `UPDATE inventory SET quantity = quantity + $1 WHERE id = $2`,
          [requiredQty, ing.inventory_id]
        );
      }
    }

    // Also reverse inventory for any standalone order_item rows (if present)
    const existingOrderItems = await client.query(
      `SELECT menu_item_id, SUM(qty) as quantity
         FROM order_item
        WHERE order_id = $1
        GROUP BY menu_item_id`,
      [id]
    );

    for (const row of existingOrderItems.rows) {
      const menuItemId = row.menu_item_id;
      const qty = parseInt(row.quantity, 10) || 0;

      const ingredients = await client.query(
        `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
        [menuItemId]
      );

      for (const ing of ingredients.rows) {
        const requiredQty = parseFloat(ing.quantity) * qty;
        await client.query(
          `UPDATE inventory SET quantity = quantity + $1 WHERE id = $2`,
          [requiredQty, ing.inventory_id]
        );
      }
    }

    // 2) Delete existing combo items and combos (and standalone order_items)
    console.log(`  Clearing existing order items...`);
    await client.query(
      `DELETE FROM combo_item WHERE combo_id IN (SELECT id FROM order_combo WHERE order_id = $1)`,
      [id]
    );
    await client.query(`DELETE FROM order_combo WHERE order_id = $1`, [id]);
    await client.query(`DELETE FROM order_item WHERE order_id = $1`, [id]);

    // 3) Insert new items (reuse creation logic)
    let totalPrice = 0;

    for (const combo of order.items) {
      const { combo_type_id, combo_items } = combo;

      if (!combo_items || combo_items.length === 0) {
        throw new Error("Combo has no items");
      }

      // Ensure combo type exists
      const comboTypeCheck = await client.query(
        `SELECT base_price FROM combo_type WHERE id = $1`,
        [combo_type_id]
      );

      if (comboTypeCheck.rows.length === 0) {
        throw new Error(
          `Invalid combo_type_id: ${combo_type_id}. This combo type does not exist in the database.`
        );
      }

      let comboPrice = 0;

      if (combo_type_id !== 5) {
        comboPrice = parseFloat(comboTypeCheck.rows[0]?.base_price ?? 0);
      } else {
        // A la carte pricing based on menu_item prices
        for (const item of combo_items) {
          const priceRes = await client.query(
            `SELECT price FROM menu_item WHERE id = $1`,
            [item.menu_item_id]
          );
          const price = parseFloat(priceRes.rows[0]?.price ?? 0);
          comboPrice += price * (item.quantity ?? 1);
        }
      }

      // Validate inventory availability before committing
      for (const item of combo_items) {
        const { menu_item_id, quantity } = item;

        const ingredients = await client.query(
          `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
          [menu_item_id]
        );

        for (const ing of ingredients.rows) {
          const inv = await client.query(
            `SELECT quantity FROM inventory WHERE id = $1`,
            [ing.inventory_id]
          );
          const availableQty = parseFloat(inv.rows[0]?.quantity ?? 0);
          const requiredQty = parseFloat(ing.quantity) * (quantity ?? 1);

          if (availableQty < requiredQty) {
            throw new Error(
              `Insufficient stock for inventory_id ${ing.inventory_id} (needed ${requiredQty}, have ${availableQty})`
            );
          }
        }
      }

      totalPrice += comboPrice;

      // Insert into order_combo
      const comboInsert = await client.query(
        `INSERT INTO order_combo (order_id, combo_type_id, price)
           VALUES ($1, $2, $3)
           RETURNING id`,
        [id, combo_type_id, comboPrice]
      );
      const comboId = comboInsert.rows[0].id;

      // Insert combo items + update inventory
      for (const item of combo_items) {
        const { menu_item_id, quantity } = item;

        const menuItemRes = await client.query(
          `SELECT category FROM menu_item WHERE id = $1`,
          [menu_item_id]
        );
        const itemType = menuItemRes.rows[0]?.category ?? "item";

        for (let i = 0; i < (quantity ?? 1); i++) {
          await client.query(
            `INSERT INTO combo_item (id, combo_id, menu_item_id, item_type)
               VALUES (DEFAULT, $1, $2, $3)`,
            [comboId, menu_item_id, itemType]
          );
        }

        // Deduct inventory for each ingredient
        const ingredients = await client.query(
          `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
          [menu_item_id]
        );

        for (const ing of ingredients.rows) {
          const requiredQty = parseFloat(ing.quantity) * (quantity ?? 1);
          await client.query(
            `UPDATE inventory
               SET quantity = quantity - $1
             WHERE id = $2`,
            [requiredQty, ing.inventory_id]
          );
        }
      }
    }

    // 4) Update order total
    await client.query(
      `UPDATE "order"
         SET total_price = $1,
             order_timestamp = CURRENT_TIMESTAMP(0)
       WHERE id = $2`,
      [totalPrice, id]
    );

    // 5) Update payment record (upsert style)
    const paymentRes = await client.query(
      `SELECT id FROM payment WHERE order_id = $1`,
      [id]
    );

    if (paymentRes.rows.length === 0) {
      await client.query(
        `INSERT INTO payment (id, order_id, payment_type, amount, timestamp)
           VALUES (DEFAULT, $1, $2, $3, CURRENT_TIMESTAMP(0))`,
        [id, order.payment.method, totalPrice]
      );
    } else {
      await client.query(
        `UPDATE payment
            SET payment_type = $1,
                amount = $2,
                timestamp = CURRENT_TIMESTAMP(0)
          WHERE order_id = $3`,
        [order.payment.method, totalPrice, id]
      );
    }

    // Commit transaction
    console.log(`  Committing transaction...`);
    await client.query("COMMIT");
    console.log(`  [OK] Transaction committed`);

    res.status(200).json({ success: true, order_id: id });

    // Broadcast updated unfinished orders to kitchen display
    broadcastUnfinishedOrders().catch((e) =>
      console.error("[WS] Broadcast error:", e)
    );
  } catch (error: any) {
    console.log(`  [WARN] Error occurred, rolling back transaction...`);
    await client.query("ROLLBACK");
    console.log(`  [OK] Transaction rolled back`);
    console.error(`  [ERROR] Error editing order:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: error.message || "Failed to edit order" });
  } finally {
    client.release();
    console.log(`  [OK] Database client released`);
  }
});

// Get all unfinished orders (status == In Progress)
router.get("/unfinished", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Get unfinished orders`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<any>(
      `SELECT o.*, c.full_name as customer_name
             FROM "order" o
             LEFT JOIN app_user2 c ON o.customer_id = c.user_id
             WHERE o.order_status = 'In Progress'
             ORDER BY o.order_timestamp DESC`
    );

    console.log(`  [OK] Query successful`);
    console.log(`  Orders found: ${result.rows.length}`);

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
            ci.item_type,
            COUNT(*) as quantity
          FROM order_combo oc
          JOIN combo_type ct ON ct.id = oc.combo_type_id
          JOIN combo_item ci ON ci.combo_id = oc.id
          JOIN menu_item mi ON mi.id = ci.menu_item_id
          WHERE oc.order_id = $1
          GROUP BY oc.id, oc.combo_type_id, ct.name, ci.menu_item_id, mi.name, ci.item_type
          ORDER BY oc.id, ci.item_type`,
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

    res.json(ordersWithItems);
  } catch (error) {
    console.error(`  [ERROR] Error fetching unfinished orders:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch unfinished orders" });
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
    const result = await pool.query<any>(
      `SELECT o.*, c.full_name as customer_name
             FROM "order" o
             LEFT JOIN app_user2 c ON o.customer_id = c.user_id
             ORDER BY o.order_timestamp DESC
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

// Update order status
router.patch("/:id/status", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Update order status`);

  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      console.log(`  [FAIL] Missing status`);
      return res.status(400).json({ error: "Status is required" });
    }

    console.log(`  Order ID: ${id}`);
    console.log(`  New status: ${status}`);

    const result = await pool.query(
      `UPDATE "order"
       SET order_status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Order not found`);
      return res.status(404).json({ error: "Order not found" });
    }

    console.log(`  [OK] Order status updated`);
    res.json(result.rows[0]);

    // Broadcast to WS clients after status update
    broadcastUnfinishedOrders().catch((e) =>
      console.error("[WS] Broadcast error:", e)
    );
  } catch (error) {
    console.error(`  [ERROR] Error updating order status:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to update order status" });
  }
});

// Get order by ID (catch-all parameterized route should come last)
router.get("/:id", requireAuth(), async (req, res) => {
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

export default router;

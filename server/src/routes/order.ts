/**
 * @fileoverview Order management routes.
 * Handles order creation, editing, status updates, cancellation, and refunds.
 * @module routes/order
 */

import express from "express";
import pool from "../db.js";
import { Order, MenuItem } from "../types.js";
import { requireAuth } from "../middleware/auth.js";
import {
  broadcastUnfinishedOrders,
  broadcastRecentOrders,
  broadcastInventoryUpdate,
} from "../ws.js";
import {
  validateComboPrice,
  markPremiumItems,
} from "../utils/premiumCalculations.js";

const router = express.Router();

/**
 * POST /api/order
 * Creates a new order with combos, items, and payment.
 * Validates inventory availability, calculates premium charges, and updates stock.
 *
 * @route POST /
 * @param {Object} req.body - Request body.
 * @param {number} req.body.employee_id - ID of the employee creating the order.
 * @param {number} req.body.order_type - Order type (1: dine-in, 2: to-go).
 * @param {Object} req.body.order - Order details.
 * @param {Array} req.body.order.items - Array of combo objects with items.
 * @param {Object} req.body.order.payment - Payment method info.
 * @returns {Object} 201 - Success with order_id.
 * @returns {Object} 400 - Missing required fields or invalid order_type.
 * @returns {Object} 500 - Failed to create order.
 */
router.post("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Create new order`);

  const client = await pool.connect();
  console.log(`  [OK] Database client acquired`);

  try {
    const { employee_id, order_type, order } = req.body;

    console.log(`  Order details:`);
    console.log(`    Employee ID: ${employee_id}`);
    console.log(`    Order Type: ${order_type}`);

    if (!employee_id || !order || !order.items || !order.payment) {
      console.log(`  [FAIL] Missing required fields`);
      return res.status(400).json({
        error:
          "Missing required fields: employee_id, order.items, or order.payment",
      });
    }

    if (!order_type || (order_type !== 1 && order_type !== 2)) {
      console.log(`  [FAIL] Invalid or missing order_type`);
      return res.status(400).json({
        error:
          "Missing or invalid order_type: must be 1 (dine-in) or 2 (to-go)",
      });
    }

    // Start transaction
    console.log(`  Starting transaction...`);
    await client.query("BEGIN");
    console.log(`  [OK] Transaction started`);

    // Fetch all menu items once for premium validation
    console.log(`  Fetching menu items for premium validation...`);
    const menuItemsResult = await client.query<MenuItem>(
      "SELECT * FROM menu_item"
    );
    const menuItemsMap = new Map(
      menuItemsResult.rows.map((item) => [item.id, item])
    );
    console.log(`  [OK] Loaded ${menuItemsMap.size} menu items`);

    let totalPrice = 0;

    // 1. Create the order
    console.log(`  Inserting order record...`);
    const orderRes = await client.query(
      `INSERT INTO "order" (employee_id, order_type, total_price, order_status, order_timestamp)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP(0))
       RETURNING id`,
      [employee_id, order_type, 0, "completed"]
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

      if (!combo_items || combo_items.length === 0) {
        throw new Error("Combo has no items - orders cannot be empty");
      }

      // For normal combos, start with base price
      if (combo_type_id !== 5) {
        const comboTypeRes = await client.query(
          `SELECT base_price FROM combo_type WHERE id = $1`,
          [combo_type_id]
        );
        comboPrice = parseFloat(comboTypeRes.rows[0]?.base_price ?? 0);

        // Validate premium charges for regular combos
        console.log(
          `  Validating premium charges for combo_type_id ${combo_type_id}...`
        );
        const validation = validateComboPrice(
          comboPrice,
          parseFloat(comboTypeRes.rows[0]?.base_price ?? 0),
          combo_items,
          menuItemsMap
        );

        if (!validation.isValid) {
          console.log(`  [FAIL] Premium charge validation failed`);
          console.log(`    Expected: $${validation.expectedPrice}`);
          console.log(`    Received: $${comboPrice}`);
          console.log(`    Difference: $${validation.difference}`);
          throw new Error(
            `Invalid combo price. Expected $${validation.expectedPrice} but received $${comboPrice}`
          );
        }

        // Recalculate with validated premium charges
        comboPrice = validation.expectedPrice;
        console.log(`  [OK] Premium validation passed: $${comboPrice}`);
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
        const { menu_item_id, quantity, is_half_portion } = item;

        // Fetch category for this menu item
        const menuItemRes = await client.query(
          `SELECT category FROM menu_item WHERE id = $1`,
          [menu_item_id]
        );
        const itemType = menuItemRes.rows[0]?.category ?? "item";

        // Determine if premium charge was applied to this item
        const menuItem = menuItemsMap.get(menu_item_id);
        const isPremiumApplied =
          itemType === "entree" && menuItem?.is_premium === true;

        // Insert combo item with correct category and premium flag
        for (let i = 0; i < quantity; i++) {
          await client.query(
            `INSERT INTO combo_item (id, combo_id, menu_item_id, item_type, is_premium_applied)
            VALUES (DEFAULT, $1, $2, $3, $4)`,
            [comboId, menu_item_id, itemType, isPremiumApplied]
          );
        }

        // Get ingredient list for this menu item
        const ingredients = await client.query(
          `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
          [menu_item_id]
        );

        // Apply half-portion multiplier for half-and-half sides
        const portionMultiplier = is_half_portion ? 0.5 : 1.0;

        // 5. Validate stock availability
        for (const ing of ingredients.rows) {
          const inv = await client.query(
            `SELECT quantity FROM inventory WHERE id = $1`,
            [ing.inventory_id]
          );
          const availableQty = parseFloat(inv.rows[0].quantity);
          const requiredQty =
            parseFloat(ing.quantity) * quantity * portionMultiplier;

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

    // 6. Validate order total is greater than zero
    if (totalPrice <= 0) {
      throw new Error("Order total must be greater than zero");
    }

    // 7. Update order with total price
    await client.query(
      `UPDATE "order"
         SET total_price = $1
         WHERE id = $2`,
      [totalPrice, orderId]
    );

    // 8. Insert payment record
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

    // Notify connected kitchen displays and manager dashboards
    broadcastUnfinishedOrders().catch((e) =>
      console.error("[WS] Broadcast error:", e)
    );
    broadcastRecentOrders().catch((e) =>
      console.error("[WS] Broadcast recent orders error:", e)
    );
    broadcastInventoryUpdate().catch((e) =>
      console.error("[WS] Broadcast inventory error:", e)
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

/**
 * PUT /api/order/:id
 * Edits an existing order (only for In Progress orders).
 * Reverses inventory changes and re-applies new items.
 *
 * @route PUT /:id
 * @param {string} req.params.id - Order ID to edit.
 * @param {Object} req.body - Updated order data.
 * @returns {Object} 200 - Success with order_id.
 * @returns {Object} 400 - Missing required fields or order not editable.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to edit order.
 */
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

/**
 * GET /api/order/unfinished
 * Retrieves all orders with "In Progress" status for kitchen display.
 * Includes combo items and standalone items with customer names.
 *
 * @route GET /unfinished
 * @returns {Array} 200 - Array of unfinished orders with items.
 * @returns {Object} 500 - Failed to fetch orders.
 */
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

    res.json(ordersWithItems);
  } catch (error) {
    console.error(`  [ERROR] Error fetching unfinished orders:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch unfinished orders" });
  }
});

/**
 * GET /api/order/lastcompleted
 * Retrieves the most recently completed order for kitchen undo functionality.
 *
 * @route GET /lastcompleted
 * @returns {Object} 200 - Most recent completed order.
 * @returns {Object} 404 - No completed orders found.
 * @returns {Object} 500 - Failed to fetch order.
 */
router.get("/lastcompleted", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Get last completed order`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<any>(
      `SELECT o.*, c.full_name as customer_name
       FROM "order" o
       LEFT JOIN app_user2 c ON o.customer_id = c.user_id
       WHERE LOWER(o.order_status) = 'completed'
       ORDER BY o.order_timestamp DESC
       LIMIT 1`
    );

    console.log(`  [OK] Query successful`);

    if (result.rows.length === 0) {
      console.log(`  [WARN] No completed orders found`);
      return res.status(404).json({ error: "No completed orders found" });
    }

    const order = result.rows[0];
    console.log(`  Order found: ${order.id}`);

    res.json(order);
  } catch (error) {
    console.error(`  [ERROR] Error fetching last completed order:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch last completed order" });
  }
});

/**
 * GET /api/order/recent/:limit
 * Retrieves the most recent orders up to the specified limit.
 *
 * @route GET /recent/:limit
 * @param {string} req.params.limit - Maximum number of orders to return.
 * @returns {Array} 200 - Array of recent orders.
 * @returns {Object} 400 - Invalid limit parameter.
 * @returns {Object} 500 - Failed to fetch orders.
 */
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

/**
 * GET /api/order/search
 * Searches orders by ID, date range, and/or status.
 *
 * @route GET /search
 * @param {string} [req.query.order_id] - Specific order ID to find.
 * @param {string} [req.query.date_from] - Start date for range search (YYYY-MM-DD).
 * @param {string} [req.query.date_to] - End date for range search (YYYY-MM-DD).
 * @param {string} [req.query.status] - Filter by order status.
 * @param {number} [req.query.limit=100] - Maximum results to return.
 * @returns {Array} 200 - Array of matching orders.
 * @returns {Object} 500 - Failed to search orders.
 */
router.get("/search", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Search orders`);

  try {
    const { order_id, date_from, date_to, status, limit = 100 } = req.query;

    console.log(`  Search params:`, {
      order_id,
      date_from,
      date_to,
      status,
      limit,
    });

    let query = `
      SELECT o.*, c.full_name as customer_name
      FROM "order" o
      LEFT JOIN app_user2 c ON o.customer_id = c.user_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramIndex = 1;

    // Search by order ID
    if (order_id) {
      query += ` AND o.id = $${paramIndex}`;
      params.push(parseInt(order_id as string));
      paramIndex++;
    }

    // Search by date range (with timezone conversion for consistency)
    if (date_from) {
      query += ` AND DATE(o.order_timestamp AT TIME ZONE 'America/Chicago') >= $${paramIndex}::date`;
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      query += ` AND DATE(o.order_timestamp AT TIME ZONE 'America/Chicago') <= $${paramIndex}::date`;
      params.push(date_to);
      paramIndex++;
    }

    // Filter by status
    if (status) {
      // Case-insensitive match so "complete", "Completed", etc. all work
      query += ` AND LOWER(o.order_status) = LOWER($${paramIndex})`;
      params.push(status);
      paramIndex++;
    }

    query += ` ORDER BY o.order_timestamp DESC LIMIT $${paramIndex}`;
    params.push(parseInt(limit as string) || 100);

    console.log(`  Query:`, query);
    console.log(`  Params:`, params);

    const result = await pool.query<any>(query, params);

    console.log(`  [OK] Query successful`);
    console.log(`  Orders found: ${result.rows.length}`);

    res.json(result.rows);
  } catch (error) {
    console.error(`  [ERROR] Error searching orders:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to search orders" });
  }
});

/**
 * PATCH /api/order/:id/status
 * Updates the status of an order (e.g., In Progress → Completed).
 *
 * @route PATCH /:id/status
 * @param {string} req.params.id - Order ID to update.
 * @param {Object} req.body - Request body.
 * @param {string} req.body.status - New order status.
 * @returns {Object} 200 - Updated order object.
 * @returns {Object} 400 - Missing status.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to update status.
 */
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
    broadcastRecentOrders().catch((e) =>
      console.error("[WS] Broadcast recent orders error:", e)
    );
  } catch (error) {
    console.error(`  [ERROR] Error updating order status:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to update order status" });
  }
});

/**
 * GET /api/order/:id/details
 * Retrieves detailed order information including all combos, items, and payment.
 *
 * @route GET /:id/details
 * @param {string} req.params.id - Order ID.
 * @returns {Object} 200 - Order details with combos, items, and payment info.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to fetch details.
 */
router.get("/:id/details", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Get order details`);

  try {
    const { id } = req.params;
    console.log(`  Order ID: ${id}`);

    // Get order basic info
    const orderResult = await pool.query(
      `SELECT o.*, c.full_name as customer_name
       FROM "order" o
       LEFT JOIN app_user2 c ON o.customer_id = c.user_id
       WHERE o.id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const order = orderResult.rows[0];

    // Get combo items
    const combosResult = await pool.query(
      `SELECT
        oc.id as combo_id,
        oc.combo_type_id,
        oc.price as combo_price,
        ct.name as combo_name,
        ci.id as combo_item_id,
        ci.menu_item_id,
        mi.name as item_name,
        mi.price as item_price,
        ci.item_type
      FROM order_combo oc
      JOIN combo_type ct ON ct.id = oc.combo_type_id
      JOIN combo_item ci ON ci.combo_id = oc.id
      JOIN menu_item mi ON mi.id = ci.menu_item_id
      WHERE oc.order_id = $1
      ORDER BY oc.id, ci.item_type`,
      [id]
    );

    // Group items by combo
    const combos = combosResult.rows.reduce((acc: any[], item: any) => {
      let combo = acc.find((c) => c.combo_id === item.combo_id);
      if (!combo) {
        combo = {
          combo_id: item.combo_id,
          combo_type_id: item.combo_type_id,
          combo_name: item.combo_name,
          combo_price: parseFloat(item.combo_price),
          items: [],
        };
        acc.push(combo);
      }
      combo.items.push({
        combo_item_id: item.combo_item_id,
        menu_item_id: item.menu_item_id,
        name: item.item_name,
        price: parseFloat(item.item_price),
        type: item.item_type,
      });
      return acc;
    }, []);

    // Get standalone items from order_item table
    const standaloneItemsResult = await pool.query(
      `SELECT
         oi.id as order_item_id,
         oi.menu_item_id,
         mi.name as item_name,
         mi.price as item_price,
         mi.category as item_type,
         oi.qty as quantity
       FROM order_item oi
       JOIN menu_item mi ON mi.id = oi.menu_item_id
       WHERE oi.order_id = $1
       ORDER BY mi.category, mi.name`,
      [id]
    );

    const items = standaloneItemsResult.rows.map((row) => ({
      order_item_id: row.order_item_id,
      menu_item_id: row.menu_item_id,
      name: row.item_name,
      price: parseFloat(row.item_price),
      type: row.item_type,
      quantity: parseInt(row.quantity, 10) || 1,
    }));

    // Get payment info
    const paymentResult = await pool.query(
      `SELECT * FROM payment WHERE order_id = $1`,
      [id]
    );

    res.json({
      ...order,
      combos,
      items,
      payment: paymentResult.rows[0] || null,
    });

    console.log(`  [OK] Order details retrieved`);
  } catch (error) {
    console.error(`  [ERROR] Error fetching order details:`, error);
    res.status(500).json({ error: "Failed to fetch order details" });
  }
});

/**
 * POST /api/order/:id/cancel
 * Cancels an order with manager approval. Optionally restores inventory.
 * Only works for orders that are not already cancelled or completed.
 *
 * @route POST /:id/cancel
 * @param {string} req.params.id - Order ID to cancel.
 * @param {Object} req.body - Request body.
 * @param {number} req.body.manager_id - ID of approving manager.
 * @param {string} [req.body.reason] - Reason for cancellation.
 * @param {boolean} [req.body.restore_inventory=true] - Whether to restore inventory.
 * @returns {Object} 200 - Success confirmation with details.
 * @returns {Object} 400 - Order already cancelled or completed.
 * @returns {Object} 403 - Invalid manager credentials.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to cancel order.
 */
router.post(
  "/:id/cancel",
  requireAuth(["manager", "admin"]),
  async (req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [ORDER] Cancel order`);

    const client = await pool.connect();

    try {
      const { id } = req.params;
      const { manager_id, reason, restore_inventory = true } = req.body;

      console.log(`  Order ID: ${id}`);
      console.log(`  Manager ID: ${manager_id}`);
      console.log(`  Reason: ${reason}`);

      if (!manager_id) {
        return res.status(400).json({ error: "Manager approval required" });
      }

      // Verify manager exists and has manager role
      const managerCheck = await client.query(
        `SELECT * FROM app_user2 WHERE user_id = $1 AND role IN ('manager', 'admin')`,
        [manager_id]
      );

      if (managerCheck.rows.length === 0) {
        return res.status(403).json({
          error: "Invalid manager credentials or insufficient permissions",
        });
      }

      // Get order info
      const orderResult = await client.query(
        `SELECT * FROM "order" WHERE id = $1`,
        [id]
      );

      if (orderResult.rows.length === 0) {
        return res.status(404).json({ error: "Order not found" });
      }

      const order = orderResult.rows[0];

      // Check if order can be cancelled
      if (order.order_status === "Cancelled") {
        return res.status(400).json({ error: "Order is already cancelled" });
      }

      if (order.order_status === "Completed") {
        return res.status(400).json({
          error: "Cannot cancel completed order",
          message: "Use refund instead for completed orders",
        });
      }

      await client.query("BEGIN");

      // Restore inventory if requested
      if (restore_inventory) {
        // Get all combo items for this order
        const comboItemsResult = await client.query(
          `SELECT ci.menu_item_id, COUNT(*) as quantity
         FROM order_combo oc
         JOIN combo_item ci ON ci.combo_id = oc.id
         WHERE oc.order_id = $1
         GROUP BY ci.menu_item_id`,
          [id]
        );

        // Restore inventory for each item
        for (const item of comboItemsResult.rows) {
          const ingredients = await client.query(
            `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
            [item.menu_item_id]
          );

          for (const ing of ingredients.rows) {
            const restoreQty =
              parseFloat(ing.quantity) * parseInt(item.quantity);
            await client.query(
              `UPDATE inventory SET quantity = quantity + $1 WHERE id = $2`,
              [restoreQty, ing.inventory_id]
            );
          }
        }
        console.log(`  [OK] Inventory restored`);
      }

      // Update order status to Cancelled
      await client.query(
        `UPDATE "order"
       SET order_status = 'Cancelled'
       WHERE id = $1`,
        [id]
      );

      await client.query("COMMIT");

      console.log(`  [OK] Order cancelled successfully`);
      res.json({
        success: true,
        message: "Order cancelled successfully",
        order_id: id,
        cancelled_by: manager_id,
        reason: reason || "No reason provided",
      });

      // Broadcast to kitchen displays and manager dashboards
      broadcastUnfinishedOrders().catch((e) =>
        console.error("[WS] Broadcast error:", e)
      );
      broadcastRecentOrders().catch((e) =>
        console.error("[WS] Broadcast recent orders error:", e)
      );
      broadcastInventoryUpdate().catch((e) =>
        console.error("[WS] Broadcast inventory error:", e)
      );
    } catch (error: any) {
      await client.query("ROLLBACK");
      console.error(`  [ERROR] Error cancelling order:`, error);
      res
        .status(500)
        .json({ error: error.message || "Failed to cancel order" });
    } finally {
      client.release();
    }
  }
);

/**
 * POST /api/order/:id/refund
 * Processes a full or partial refund for an order.
 * Requires manager approval. Can optionally restore inventory.
 *
 * @route POST /:id/refund
 * @param {string} req.params.id - Order ID to refund.
 * @param {Object} req.body - Request body.
 * @param {number} req.body.manager_id - ID of approving manager.
 * @param {number} [req.body.refund_amount] - Amount to refund (required for partial).
 * @param {string} [req.body.reason] - Reason for refund.
 * @param {string} [req.body.refund_type='full'] - 'full' or 'partial'.
 * @param {boolean} [req.body.restore_inventory=false] - Whether to restore inventory.
 * @returns {Object} 200 - Success confirmation with refund details.
 * @returns {Object} 400 - Invalid refund or already refunded.
 * @returns {Object} 403 - Invalid manager credentials.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to process refund.
 */
router.post(
  "/:id/refund",
  requireAuth(["manager", "admin"]),
  async (req, res) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [ORDER] Process refund`);

    const client = await pool.connect();

    try {
      const { id } = req.params;
      const {
        manager_id,
        refund_amount,
        reason,
        refund_type = "full",
        restore_inventory = false,
      } = req.body;

      console.log(`  Order ID: ${id}`);
      console.log(`  Manager ID: ${manager_id}`);
      console.log(`  Refund Type: ${refund_type}`);
      console.log(`  Refund Amount: ${refund_amount}`);
      console.log(`  Restore Inventory: ${restore_inventory}`);

      if (!manager_id) {
        return res
          .status(400)
          .json({ error: "Manager approval required for refunds" });
      }

      // Verify manager
      const managerCheck = await client.query(
        `SELECT * FROM app_user2 WHERE user_id = $1 AND role IN ('manager', 'admin')`,
        [manager_id]
      );

      if (managerCheck.rows.length === 0) {
        return res.status(403).json({
          error: "Invalid manager credentials or insufficient permissions",
        });
      }

      // Get order and payment info
      const orderResult = await client.query(
        `SELECT o.*, p.amount as paid_amount, p.payment_type, p.id as payment_id
       FROM "order" o
       LEFT JOIN payment p ON p.order_id = o.id
       WHERE o.id = $1`,
        [id]
      );

      if (orderResult.rows.length === 0) {
        return res.status(404).json({ error: "Order not found" });
      }

      const order = orderResult.rows[0];

      if (
        order.order_status === "Refunded" ||
        order.order_status === "Cancelled"
      ) {
        return res
          .status(400)
          .json({ error: "Order has already been refunded or cancelled" });
      }

      const orderTotal = parseFloat(order.total_price);
      let actualRefundAmount = orderTotal;

      if (refund_type === "partial") {
        if (!refund_amount || refund_amount <= 0) {
          return res
            .status(400)
            .json({ error: "Refund amount required for partial refund" });
        }
        if (refund_amount > orderTotal) {
          return res
            .status(400)
            .json({ error: "Refund amount cannot exceed order total" });
        }
        actualRefundAmount = refund_amount;
      }

      await client.query("BEGIN");

      // Restore inventory if requested (for cancel & refund combined action)
      if (restore_inventory) {
        // Get all combo items for this order
        const comboItemsResult = await client.query(
          `SELECT ci.menu_item_id, COUNT(*) as quantity
         FROM order_combo oc
         JOIN combo_item ci ON ci.combo_id = oc.id
         WHERE oc.order_id = $1
         GROUP BY ci.menu_item_id`,
          [id]
        );

        // Restore inventory for each item
        for (const item of comboItemsResult.rows) {
          const ingredients = await client.query(
            `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
            [item.menu_item_id]
          );

          for (const ing of ingredients.rows) {
            const restoreQty =
              parseFloat(ing.quantity) * parseInt(item.quantity);
            await client.query(
              `UPDATE inventory SET quantity = quantity + $1 WHERE id = $2`,
              [restoreQty, ing.inventory_id]
            );
          }
        }
        console.log(`  [OK] Inventory restored`);
      }

      // Update order status - use "Cancelled" if inventory is restored, otherwise refund status
      const newStatus = restore_inventory
        ? "Cancelled"
        : refund_type === "full"
        ? "Refunded"
        : "Partially Refunded";
      await client.query(
        `UPDATE "order"
       SET order_status = $1
       WHERE id = $2`,
        [newStatus, id]
      );

      // Insert refund payment record (negative amount)
      await client.query(
        `INSERT INTO payment (order_id, payment_type, amount, timestamp)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP(0))`,
        [id, "refund", -actualRefundAmount]
      );

      await client.query("COMMIT");

      console.log(`  [OK] Refund processed successfully`);
      res.json({
        success: true,
        message: `${restore_inventory ? "Order cancelled and " : ""}${
          refund_type === "full" ? "Full" : "Partial"
        } refund processed successfully`,
        order_id: id,
        refund_amount: actualRefundAmount,
        refund_type: refund_type,
        inventory_restored: restore_inventory,
        processed_by: manager_id,
        reason: reason || "No reason provided",
      });

      // Broadcast updates
      broadcastUnfinishedOrders().catch((e) =>
        console.error("[WS] Broadcast error:", e)
      );
      broadcastRecentOrders().catch((e) =>
        console.error("[WS] Broadcast recent orders error:", e)
      );
      if (restore_inventory) {
        broadcastInventoryUpdate().catch((e) =>
          console.error("[WS] Broadcast inventory error:", e)
        );
      }
    } catch (error: any) {
      await client.query("ROLLBACK");
      console.error(`  [ERROR] Error processing refund:`, error);
      res
        .status(500)
        .json({ error: error.message || "Failed to process refund" });
    } finally {
      client.release();
    }
  }
);

/**
 * PATCH /api/order/:id/edit
 * Edits order items for an In Progress order.
 * Restores original inventory and applies new item deductions.
 *
 * @route PATCH /:id/edit
 * @param {string} req.params.id - Order ID to edit.
 * @param {Object} req.body - Request body.
 * @param {Array} req.body.items - New array of combo/item objects.
 * @param {number} [req.body.employee_id] - Employee making the edit.
 * @returns {Object} 200 - Success with new total.
 * @returns {Object} 400 - Invalid items or order not editable.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to edit order.
 */
router.patch("/:id/edit", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Edit order`);

  const client = await pool.connect();

  try {
    const { id } = req.params;
    const { items, employee_id } = req.body;

    console.log(`  Order ID: ${id}`);
    console.log(`  Employee ID: ${employee_id}`);

    // Get order info
    const orderResult = await client.query(
      `SELECT * FROM "order" WHERE id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const order = orderResult.rows[0];

    // Only allow editing In Progress orders
    if (order.order_status !== "In Progress") {
      return res.status(400).json({
        error: "Cannot edit order",
        message: "Only orders with 'In Progress' status can be edited",
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Items are required" });
    }

    await client.query("BEGIN");

    // Get current order items and restore inventory
    const currentCombos = await client.query(
      `SELECT ci.menu_item_id, COUNT(*) as quantity
       FROM order_combo oc
       JOIN combo_item ci ON ci.combo_id = oc.id
       WHERE oc.order_id = $1
       GROUP BY ci.menu_item_id`,
      [id]
    );

    // Restore inventory for current items
    for (const item of currentCombos.rows) {
      const ingredients = await client.query(
        `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
        [item.menu_item_id]
      );

      for (const ing of ingredients.rows) {
        const restoreQty = parseFloat(ing.quantity) * parseInt(item.quantity);
        await client.query(
          `UPDATE inventory SET quantity = quantity + $1 WHERE id = $2`,
          [restoreQty, ing.inventory_id]
        );
      }
    }

    // Delete current combo items and combos
    await client.query(
      `DELETE FROM combo_item WHERE combo_id IN (SELECT id FROM order_combo WHERE order_id = $1)`,
      [id]
    );
    await client.query(`DELETE FROM order_combo WHERE order_id = $1`, [id]);

    // Add new items (same logic as create order)
    let totalPrice = 0;

    for (const combo of items) {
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
        // For a la carte, sum up each item's price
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

      // Insert order_combo
      const comboInsert = await client.query(
        `INSERT INTO order_combo (order_id, combo_type_id, price)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [id, combo_type_id, comboPrice]
      );
      const comboId = comboInsert.rows[0].id;

      // Insert combo items and update inventory
      for (const item of combo_items) {
        const { menu_item_id, quantity, is_half_portion } = item;

        const menuItemRes = await client.query(
          `SELECT category FROM menu_item WHERE id = $1`,
          [menu_item_id]
        );
        const itemType = menuItemRes.rows[0]?.category ?? "item";

        for (let i = 0; i < quantity; i++) {
          await client.query(
            `INSERT INTO combo_item (combo_id, menu_item_id, item_type)
             VALUES ($1, $2, $3)`,
            [comboId, menu_item_id, itemType]
          );
        }

        // Update inventory
        const ingredients = await client.query(
          `SELECT inventory_id, quantity FROM menu_item_ingredient WHERE menu_item_id = $1`,
          [menu_item_id]
        );

        // Apply half-portion multiplier for half-and-half sides
        const portionMultiplier = is_half_portion ? 0.5 : 1.0;

        for (const ing of ingredients.rows) {
          const requiredQty =
            parseFloat(ing.quantity) * quantity * portionMultiplier;

          // Check stock
          const inv = await client.query(
            `SELECT quantity FROM inventory WHERE id = $1`,
            [ing.inventory_id]
          );

          if (parseFloat(inv.rows[0].quantity) < requiredQty) {
            throw new Error(
              `Insufficient stock for inventory_id ${ing.inventory_id}`
            );
          }

          await client.query(
            `UPDATE inventory SET quantity = quantity - $1 WHERE id = $2`,
            [requiredQty, ing.inventory_id]
          );
        }
      }
    }

    // Update order total
    await client.query(`UPDATE "order" SET total_price = $1 WHERE id = $2`, [
      totalPrice,
      id,
    ]);

    // Update payment amount
    await client.query(`UPDATE payment SET amount = $1 WHERE order_id = $2`, [
      totalPrice,
      id,
    ]);

    await client.query("COMMIT");

    console.log(`  [OK] Order edited successfully`);
    res.json({
      success: true,
      message: "Order updated successfully",
      order_id: id,
      new_total: totalPrice,
    });

    // Broadcast to kitchen displays and manager dashboards
    broadcastUnfinishedOrders().catch((e) =>
      console.error("[WS] Broadcast error:", e)
    );
    broadcastRecentOrders().catch((e) =>
      console.error("[WS] Broadcast recent orders error:", e)
    );
    broadcastInventoryUpdate().catch((e) =>
      console.error("[WS] Broadcast inventory error:", e)
    );
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error(`  [ERROR] Error editing order:`, error);
    res.status(500).json({ error: error.message || "Failed to edit order" });
  } finally {
    client.release();
  }
});

/**
 * DELETE /api/order/:id
 * Permanently deletes an order from history (hard delete).
 * Removes all related records (combos, items, payments).
 * Requires manager or admin role.
 *
 * @route DELETE /:id
 * @param {string} req.params.id - Order ID to delete.
 * @returns {Object} 200 - Success confirmation.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to delete order.
 */
router.delete("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Delete order from history`);

  const client = await pool.connect();

  try {
    const { id } = req.params;
    console.log(`  Order ID: ${id}`);

    // Check if order exists
    const orderResult = await client.query(
      `SELECT * FROM "order" WHERE id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    await client.query("BEGIN");

    // Delete related records in order (foreign key constraints)
    // Delete combo items first
    await client.query(
      `DELETE FROM combo_item WHERE combo_id IN (SELECT id FROM order_combo WHERE order_id = $1)`,
      [id]
    );

    // Delete order combos
    await client.query(`DELETE FROM order_combo WHERE order_id = $1`, [id]);

    // Delete order items (if any)
    await client.query(`DELETE FROM order_item WHERE order_id = $1`, [id]);

    // Delete payments
    await client.query(`DELETE FROM payment WHERE order_id = $1`, [id]);

    // Finally delete the order
    await client.query(`DELETE FROM "order" WHERE id = $1`, [id]);

    await client.query("COMMIT");

    console.log(`  [OK] Order deleted successfully`);
    res.json({
      success: true,
      message: "Order deleted successfully",
      order_id: id,
    });

    // Broadcast updates
    broadcastUnfinishedOrders().catch((e) =>
      console.error("[WS] Broadcast error:", e)
    );
    broadcastRecentOrders().catch((e) =>
      console.error("[WS] Broadcast recent orders error:", e)
    );
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error(`  [ERROR] Error deleting order:`, error);
    res.status(500).json({ error: error.message || "Failed to delete order" });
  } finally {
    client.release();
  }
});

/**
 * GET /api/order/:id
 * Retrieves a single order by ID.
 * Requires authentication.
 *
 * @route GET /:id
 * @param {string} req.params.id - Order ID.
 * @returns {Object} 200 - Order object.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to fetch order.
 */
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

/**
 * PATCH /api/order/:id/claim-points
 * Associates a guest kiosk order with a customer account and awards points.
 * Requires customer authentication via c_tok cookie.
 *
 * @route PATCH /:id/claim-points
 * @param {string} req.params.id - Order ID to claim.
 * @returns {Object} 200 - Success with points earned and total.
 * @returns {Object} 400 - Order already claimed by another customer.
 * @returns {Object} 401 - Customer authentication required.
 * @returns {Object} 404 - Order not found.
 * @returns {Object} 500 - Failed to claim points.
 */
router.patch("/:id/claim-points", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [ORDER] Claim points for order`);

  const { id } = req.params;
  console.log(`  Order ID: ${id}`);

  // Check for customer authentication via c_tok cookie
  const token = req.cookies?.c_tok;
  if (!token) {
    console.log(`  [FAIL] No customer token found`);
    return res.status(401).json({ error: "Customer authentication required" });
  }

  let customerId: number;
  try {
    const jwt = await import("jsonwebtoken");
    const decoded = jwt.verify(token, process.env.AUTH_SECRET!) as any;
    customerId = decoded.id;
    console.log(`  Customer ID from token: ${customerId}`);
  } catch (error) {
    console.log(`  [FAIL] Invalid customer token`);
    return res.status(401).json({ error: "Invalid customer token" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    console.log(`  [OK] Transaction started`);

    // 1. Validate order exists and has no customer_id
    const orderResult = await client.query(
      'SELECT id, total_price, customer_id FROM "order" WHERE id = $1',
      [id]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      console.log(`  [FAIL] Order not found`);
      return res.status(404).json({ error: "Order not found" });
    }

    const order = orderResult.rows[0];
    console.log(
      `  Order found - Total: $${order.total_price}, Customer ID: ${order.customer_id}`
    );

    if (order.customer_id !== null) {
      await client.query("ROLLBACK");
      console.log(
        `  [FAIL] Order already associated with customer ${order.customer_id}`
      );
      return res.status(400).json({
        error: "Order already associated with a customer account",
      });
    }

    // 2. Update order with customer_id
    await client.query('UPDATE "order" SET customer_id = $1 WHERE id = $2', [
      customerId,
      id,
    ]);
    console.log(`  [OK] Order updated with customer_id ${customerId}`);

    // 3. Calculate and award points (100 points per dollar)
    const pointsEarned = Math.round(order.total_price * 100);
    console.log(`  Calculated points: ${pointsEarned}`);

    const pointsResult = await client.query(
      "UPDATE app_user2 SET points = points + $1 WHERE user_id = $2 RETURNING points",
      [pointsEarned, customerId]
    );

    const totalPoints = pointsResult.rows[0].points;
    console.log(`  [OK] Points awarded. New total: ${totalPoints}`);

    await client.query("COMMIT");
    console.log(`  [OK] Transaction committed`);

    res.json({
      success: true,
      order_id: parseInt(id),
      points_earned: pointsEarned,
      total_points: totalPoints,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(`  [ERROR] Error claiming points:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Failed to claim points" });
  } finally {
    client.release();
  }
});

export default router;

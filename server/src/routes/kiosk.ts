/**
 * @fileoverview Kiosk public API routes.
 * Provides menu data and order creation for self-service kiosks.
 * @module routes/kiosk
 */

import { Router } from "express";
import { pool } from "../db.js";
import {
  broadcastUnfinishedOrders,
  broadcastRecentOrders,
  broadcastInventoryUpdate,
} from "../ws.js";

const r = Router();

/**
 * GET /api/kiosk/active-kiosks
 * Retrieves all active kiosks for kiosk selection screen.
 * Public endpoint (no auth required).
 *
 * @route GET /active-kiosks
 * @returns {Array} 200 - Array of active kiosks with id, name, location, status.
 * @returns {Object} 500 - Failed to fetch kiosks.
 */
r.get("/active-kiosks", async (_req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [KIOSK] Fetching active kiosks`);

  try {
    const result = await pool.query(
      `SELECT id, name, location, status
       FROM kiosk
       WHERE status = 'active'
       ORDER BY id`
    );

    console.log(`  Found ${result.rows.length} active kiosks`);
    res.json(result.rows);
  } catch (error) {
    console.error(`  [ERROR] Failed to fetch active kiosks:`, error);
    res.status(500).json({ error: "Failed to fetch active kiosks" });
  }
});

/**
 * GET /api/kiosk/menu
 * Retrieves all available menu items for kiosk display.
 *
 * @route GET /menu
 * @returns {Array} 200 - Array of available menu items.
 */
r.get("/menu", async (_req, res) => {
  const q = `
    select id, name, category, price, availability, is_seasonal
    from menu_item
    where availability = true
    order by category, name
  `;
  const { rows } = await pool.query(q);
  res.json(rows);
});

/**
 * GET /api/kiosk/limited-time
 * Retrieves seasonal/limited-time menu items.
 *
 * @route GET /limited-time
 * @returns {Array} 200 - Array of seasonal menu items.
 */
r.get("/limited-time", async (_req, res) => {
  const q = `
    select id, name, category, price, is_seasonal, image_url
    from menu_item
    where availability = true
      and is_seasonal = true
    order by name asc
  `;
  const { rows } = await pool.query(q);
  res.json(rows);
});

/**
 * GET /api/kiosk/combos
 * Retrieves all combo types with pricing and item counts.
 *
 * @route GET /combos
 * @returns {Array} 200 - Array of combo types.
 */
r.get("/combos", async (_req, res) => {
  const q = `
    select id, name, num_entrees, num_sides, base_price
    from combo_type
    order by id
  `;
  const { rows } = await pool.query(q);
  res.json(rows);
});

/**
 * POST /api/kiosk/orders
 * Creates a new order from kiosk.
 * Handles combo orders, individual items, inventory deduction, and customer points.
 *
 * @route POST /orders
 * @param {Object} req.body - Order data.
 * @param {Array} req.body.items - Array of combo or item objects.
 * @param {number} req.body.order_type - 1 (dine-in) or 2 (to-go).
 * @param {number} [req.body.customer_id] - Optional customer ID for points.
 * @param {number} [req.body.total_price] - Total price including tax/tip.
 * @param {number} [req.body.subtotal_for_points] - Subtotal for points calculation.
 * @param {string} req.body.payment_method - Payment method used.
 * @returns {Object} 201 - Order ID, total price, and points earned.
 * @returns {Object} 400 - Invalid order data.
 */
r.post("/orders", async (req, res) => {
  const client = await pool.connect();
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [KIOSK] Create order`);

  try {
    const {
      items,
      order_type,
      customer_id,
      total_price,
      subtotal_for_points,
      payment_method,
      reward_redeemed = false,
      reward_spent = 0,
    } = req.body as any;

    const rewardCost = Math.max(0, Number(reward_spent) || (reward_redeemed ? 10_000 : 0));

    console.log(`  Received items:`, JSON.stringify(items, null, 2));
    console.log(`  Order Type: ${order_type}`);
    console.log(`  Customer ID: ${customer_id || "Guest"}`);
    console.log(`  Total price from frontend: ${total_price}`);
    console.log(`  Subtotal for points from frontend: ${subtotal_for_points}`);
    console.log(`  Payment Method: ${payment_method}`);
    console.log(`  Reward redeemed: ${reward_redeemed}`);
    console.log(`  Reward cost: ${rewardCost}`);

    if (!Array.isArray(items) || items.length === 0) {
      console.log(`  [FAIL] No items provided`);
      return res.status(400).json({ error: "no_items" });
    }

    if (!order_type || (order_type !== 1 && order_type !== 2)) {
      console.log(`  [FAIL] Invalid or missing order_type`);
      return res.status(400).json({
        error: "order_type_required",
        message: "order_type must be 1 (dine-in) or 2 (to-go)",
      });
    }

    if (rewardCost > 0 && !customer_id) {
      console.log(`  [FAIL] Reward requested without authenticated customer`);
      return res.status(400).json({ error: "reward_requires_login" });
    }

    if (payment_method === "cash") {
      console.log(`  [FAIL] Cash is not accepted on kiosk`);
      return res.status(400).json({ error: "payment_not_supported", message: "Cash payments are only available at the cashier terminal." });
    }

    await client.query("begin");
    console.log(`  Transaction started`);

    let total = 0;

    const insOrder = `
      insert into "order"(employee_id, order_type, total_price, order_status, order_timestamp, customer_id)
      values (null, $1, $2, 'In Progress', date_trunc('second', now()), $3)
      returning id
    `;
    const o = await client.query(insOrder, [
      order_type,
      0,
      customer_id || null,
    ]);
    const orderId = o.rows[0].id;
    console.log(`  Order created with ID: ${orderId}`);

    let rewardCombos = 0;
    let rewardLines = 0;

    for (const item of items) {
      // Handle combo orders
      if (item.combo_type_id && item.combo_items) {
        console.log(
          `  Processing combo type ${item.combo_type_id} with ${item.combo_items.length} items`
        );

        const comboTypeRes = await client.query(
          `select base_price from combo_type where id = $1`,
          [item.combo_type_id]
        );

        if (comboTypeRes.rows.length === 0) {
          throw new Error(`Combo type ${item.combo_type_id} not found`);
        }

        const isReward = !!item.is_reward;
        if (isReward) {
          rewardCombos += 1;
          rewardLines += 1;
          if (item.combo_type_id !== 1) {
            throw new Error("Reward can only be applied to Bowl combo");
          }
        }

        if (rewardCombos > 1) {
          throw new Error("Only one reward combo is allowed per order");
        }

        let comboPrice = isReward ? 0 : Number(comboTypeRes.rows[0].base_price) || 0;
        console.log(`  Combo base price: ${comboPrice} ${isReward ? "(reward applied)" : ""}`);

        // For a la carte (combo_type_id = 5), sum up item prices
        if (item.combo_type_id === 5) {
          comboPrice = 0;
          for (const comboItem of item.combo_items) {
            const menuItemRes = await client.query(
              `select price from menu_item where id = $1`,
              [comboItem.menu_item_id]
            );
            if (menuItemRes.rows.length === 0) {
              throw new Error(`Menu item ${comboItem.menu_item_id} not found`);
            }
            const itemPrice = Number(menuItemRes.rows[0].price);
            comboPrice += itemPrice * (comboItem.quantity || 1);
          }
          console.log(`  A la carte total: ${comboPrice}`);
        }

        total += comboPrice;

        // Insert into order_combo
        const comboInsert = await client.query(
          `insert into order_combo(order_id, combo_type_id, price)
           values ($1, $2, $3)
           returning id`,
          [orderId, item.combo_type_id, comboPrice]
        );
        const comboId = comboInsert.rows[0].id;
        console.log(`  Combo inserted with ID: ${comboId}`);

        // Insert combo items and deduct inventory
        for (const comboItem of item.combo_items) {
          const menuItemRes = await client.query(
            `select category from menu_item where id = $1`,
            [comboItem.menu_item_id]
          );

          if (menuItemRes.rows.length > 0) {
            const itemType = menuItemRes.rows[0].category;
            for (let i = 0; i < (comboItem.quantity || 1); i++) {
              await client.query(
                `insert into combo_item(combo_id, menu_item_id, item_type)
                 values ($1, $2, $3)`,
                [comboId, comboItem.menu_item_id, itemType]
              );
            }

            // Deduct inventory for this menu item
            const ingredients = await client.query(
              `SELECT mii.inventory_id, mii.quantity, inv.category AS inventory_category
                 FROM menu_item_ingredient mii
                 JOIN inventory inv ON inv.id = mii.inventory_id
                WHERE mii.menu_item_id = $1`,
              [comboItem.menu_item_id]
            );

            // Apply half-portion multiplier for half-and-half sides
            const portionMultiplier = comboItem.is_half_portion ? 0.5 : 1.0;

            for (const ing of ingredients.rows) {
              if (itemType !== "drink" && ing.inventory_category === "drink") {
                console.warn(
                  `[Order] Skipping mismatched drink ingredient for menu_item ${comboItem.menu_item_id}: inventory ${ing.inventory_id}`
                );
                continue;
              }

              const requiredQty =
                parseFloat(ing.quantity) *
                (comboItem.quantity || 1) *
                portionMultiplier;

              // Check stock availability
              const inv = await client.query(
                `SELECT quantity FROM inventory WHERE id = $1`,
                [ing.inventory_id]
              );
              const availableQty = parseFloat(inv.rows[0]?.quantity || 0);

              if (availableQty < requiredQty) {
                console.log(
                  `  [WARN] Low stock for inventory_id ${ing.inventory_id} (needed ${requiredQty}, have ${availableQty})`
                );
                // Continue anyway - don't block orders due to inventory tracking issues
              }

              // Subtract inventory
              await client.query(
                `UPDATE inventory SET quantity = quantity - $1 WHERE id = $2`,
                [requiredQty, ing.inventory_id]
              );
            }
          }
        }
      } else if (item.menu_item_id) {
        // Handle individual menu items
        console.log(`  Processing menu item ${item.menu_item_id}`);

        const priceRes = await client.query(
          `select price, category from menu_item where id = $1`,
          [item.menu_item_id]
        );

        if (priceRes.rows.length === 0) {
          throw new Error(`Menu item ${item.menu_item_id} not found`);
        }

        const unitPrice = Number(priceRes.rows[0].price);
        const itemCategory = priceRes.rows[0].category;
        const qty = item.qty || 1;
        if (item.is_reward) {
          rewardLines += 1;
        }

        const lineTotal = item.is_reward ? 0 : unitPrice * qty;
        total += lineTotal;

        const insItem = `
          insert into order_item(order_id, menu_item_id, qty, unit_price)
          values ($1, $2, $3, $4)
        `;
        await client.query(insItem, [
          orderId,
          item.menu_item_id,
          qty,
          item.is_reward ? 0 : unitPrice,
        ]);

        // Deduct inventory for individual menu item
        const ingredients = await client.query(
          `SELECT mii.inventory_id, mii.quantity, inv.category AS inventory_category
             FROM menu_item_ingredient mii
             JOIN inventory inv ON inv.id = mii.inventory_id
            WHERE mii.menu_item_id = $1`,
          [item.menu_item_id]
        );

        for (const ing of ingredients.rows) {
          if (itemCategory !== "drink" && ing.inventory_category === "drink") {
            console.warn(
              `[Order] Skipping mismatched drink ingredient for menu_item ${item.menu_item_id}: inventory ${ing.inventory_id}`
            );
            continue;
          }

          const requiredQty = parseFloat(ing.quantity) * qty;

          await client.query(
            `UPDATE inventory SET quantity = quantity - $1 WHERE id = $2`,
            [requiredQty, ing.inventory_id]
          );
        }
      }
    }

    if (reward_redeemed && rewardCombos === 0) {
      throw new Error("Reward redemption requested without reward combo item");
    }

    if (!reward_redeemed && rewardCombos > 0) {
      throw new Error("Reward combo detected but reward_redeemed flag not set");
    }

    if (rewardCost > 0 && rewardLines === 0) {
      throw new Error("Reward points spent but no reward items found");
    }

    // Use total_price from frontend if provided (includes tax and tip), otherwise use calculated total
    if (total_price !== undefined && total_price > 0) {
      total = Math.round(total_price * 100) / 100;
      console.log(`  Using frontend total_price: $${total}`);
    } else {
      total = Math.round(total * 100) / 100;
      console.log(`  Using calculated total: $${total}`);
    }

    // Validate order total is greater than zero
    if (total <= 0 && rewardCost === 0) {
      console.log(`  [FAIL] Order total must be greater than zero (no reward)`);
      await client.query("rollback");
      return res.status(400).json({
        error: "invalid_total",
        message: "Order total must be greater than zero",
      });
    }

    // Update order with total price
    await client.query(`update "order" set total_price = $1 where id = $2`, [
      total,
      orderId,
    ]);

    console.log(`  Order total: ${total}`);
    console.log(`  Total type: ${typeof total}`);

    // Award points to customer (100 points per dollar) - based on subtotal only (no tax)
    if (customer_id) {
      const pointsBase = subtotal_for_points || total;
      const pointsEarned = Math.round(pointsBase * 100);
      console.log(
        `  Calculation: Math.round(${pointsBase} * 100) = ${pointsEarned} (base: ${
          subtotal_for_points ? "subtotal" : "total"
        })`
      );
      console.log(`  Reward cost: ${rewardCost}`);

      const customerRes = await client.query(
        `SELECT points FROM app_user2 WHERE user_id = $1 FOR UPDATE`,
        [customer_id]
      );

      const currentPoints = Number(customerRes.rows?.[0]?.points ?? 0);

      if (rewardCost > 0 && currentPoints < rewardCost) {
        throw new Error("insufficient_points");
      }

      const newBalance = currentPoints - rewardCost + pointsEarned;

      const updateResult = await client.query(
        `UPDATE app_user2 SET points = $1 WHERE user_id = $2 RETURNING points`,
        [newBalance, customer_id]
      );

      console.log(
        `  [OK] Points updated. Earned: ${pointsEarned}, Spent: ${rewardCost}, New total: ${updateResult.rows[0]?.points}`
      );
    }

    // add entry to "payment" table
    await client.query(
      `INSERT INTO payment (order_id, payment_type, amount, timestamp)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP(0))`,
      [orderId, payment_method, total]
    );

    await client.query("commit");
    console.log(`  Transaction committed`);
    console.log(`  [SUCCESS] Order created with ID ${orderId}`);

    let pointsBase = subtotal_for_points || total;
    const pointsEarned = Math.round(pointsBase * 100);
    console.log(
      `  [RESPONSE] Sending: order_id=${orderId}, total_price=${total}, points_earned=${pointsEarned}, points_spent=${rewardCost}`
    );
    res
      .status(201)
      .json({ order_id: orderId, total_price: total, points_earned: pointsEarned, points_spent: rewardCost });
    // Notify kitchen displays via websockets
    await broadcastUnfinishedOrders();
    await broadcastRecentOrders();
    await broadcastInventoryUpdate();
  } catch (error) {
    console.log(`  [ERROR] Order creation failed:`, error);
    await client.query("rollback");
    res.status(400).json({
      error: "order_failed",
      details: error instanceof Error ? error.message : String(error),
    });
  } finally {
    client.release();
  }
});

export default r;

/**
 * @fileoverview Menu item management routes.
 * Handles CRUD operations for menu items and their ingredients.
 * @module routes/menu-items
 */

import express from "express";
import pool from "../db.js";
import { MenuItem } from "../types.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/menu-items
 * Retrieves all menu items. Public endpoint (no auth required).
 *
 * @route GET /
 * @returns {Array} 200 - Array of all menu items.
 * @returns {Object} 500 - Failed to fetch menu items.
 */
router.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MENU] Get all menu items`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<MenuItem>("SELECT * FROM menu_item");
    console.log(`  [OK] Query successful`);
    console.log(`  Items found: ${result.rows.length}`);

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching menu items:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch menu items" });
  }
});

/**
 * GET /api/menu-items/:id
 * Retrieves a single menu item by ID. Public endpoint.
 *
 * @route GET /:id
 * @param {string} req.params.id - Menu item ID.
 * @returns {Object} 200 - Menu item object.
 * @returns {Object} 404 - Menu item not found.
 * @returns {Object} 500 - Failed to fetch menu item.
 */
router.get("/:id", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MENU] Get menu item by ID`);

  try {
    const { id } = req.params;
    console.log(`  Item ID: ${id}`);
    console.log(`  Querying database...`);

    const result = await pool.query<MenuItem>(
      "SELECT * FROM menu_item WHERE id = $1",
      [id]
    );

    console.log(`  [OK] Query successful`);
    console.log(`  Rows found: ${result.rows.length}`);

    if (result.rows.length === 0) {
      console.log(`  [FAIL] Menu item not found`);
      return res.status(404).json({ error: "Menu item not found" });
    }

    console.log(`  [OK] Returning item: ${result.rows[0].name}`);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  Error fetching menu item:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch menu item" });
  }
});

// ============================================================================
// MANAGER/ADMIN FUNCTIONS
// ============================================================================

/**
 * POST /api/menu-items
 * Creates a new menu item. Requires manager or admin role.
 *
 * @route POST /
 * @param {Object} req.body - Menu item data.
 * @param {string} req.body.name - Item name.
 * @param {string} req.body.category - Item category (e.g., 'entree', 'side').
 * @param {number} req.body.price - Item price.
 * @param {boolean} [req.body.availability=true] - Whether item is available.
 * @param {boolean} [req.body.is_seasonal=false] - Whether item is seasonal.
 * @param {boolean} [req.body.is_premium=false] - Whether item has premium charge.
 * @param {number} [req.body.premium_charge] - Premium charge amount.
 * @param {string} [req.body.image_url] - URL for item image.
 * @returns {Object} 200 - Created menu item.
 * @returns {Object} 500 - Failed to add menu item.
 */
router.post("/", requireAuth(["manager", "admin"]), async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      availability,
      is_seasonal,
      is_premium,
      premium_charge,
      image_url,
    } = req.body;

    // Enforce unique name (case-insensitive)
    const dupCheck = await pool.query(
      `SELECT 1 FROM menu_item WHERE LOWER(name) = LOWER($1) LIMIT 1`,
      [name]
    );
    if (dupCheck.rowCount) {
      return res
        .status(409)
        .json({ error: "A menu item with this name already exists" });
    }

    let result;

    // Use provided values
    result = await pool.query(
      `INSERT INTO menu_item (
          name, category, price, availability, is_seasonal, is_premium, premium_charge, image_url
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
      [
        name,
        category,
        price,
        availability ?? true,
        is_seasonal ?? false,
        is_premium ?? false,
        premium_charge,
        image_url,
      ]
    );

    res.json(result.rows[0]);
  } catch (err) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      return res
        .status(409)
        .json({ error: "A menu item with this name already exists" });
    }
    console.error("Error adding menu item:", err);
    res.status(500).json({ error: "Failed to add menu item" });
  }
});

/**
 * PATCH /api/menu-items/:id/price
 * Updates the price of a menu item. Requires manager or admin role.
 *
 * @route PATCH /:id/price
 * @param {string} req.params.id - Menu item ID.
 * @param {Object} req.body - Request body.
 * @param {number} req.body.price - New price.
 * @returns {Object} 200 - Updated menu item.
 * @returns {Object} 404 - Item not found.
 * @returns {Object} 500 - Failed to update price.
 */
router.patch(
  "/:id/price",
  requireAuth(["manager", "admin"]),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { price } = req.body;

      const result = await pool.query<MenuItem>(
        `UPDATE menu_item SET price = $1 WHERE id = $2 RETURNING *`,
        [price, id]
      );

      if (!result.rows.length)
        return res.status(404).json({ error: "Item not found" });

      res.json(result.rows[0]);
    } catch (err) {
      console.error("Error updating price:", err);
      res.status(500).json({ error: "Failed to update price" });
    }
  }
);

/**
 * PUT /api/menu-items/:id
 * Performs a full update of a menu item. Requires manager or admin role.
 * Only updates fields that are provided in the request body.
 *
 * @route PUT /:id
 * @param {string} req.params.id - Menu item ID.
 * @param {Object} req.body - Fields to update.
 * @param {string} [req.body.name] - Item name.
 * @param {number} [req.body.price] - Item price.
 * @param {string} [req.body.category] - Item category.
 * @param {boolean} [req.body.is_seasonal] - Seasonal flag.
 * @param {boolean} [req.body.is_premium] - Premium flag.
 * @param {number} [req.body.premium_charge] - Premium charge amount.
 * @param {string} [req.body.image_url] - Image URL.
 * @returns {Object} 200 - Updated menu item.
 * @returns {Object} 400 - No fields provided.
 * @returns {Object} 404 - Item not found.
 * @returns {Object} 500 - Failed to update.
 */
router.put("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MENU] Full update menu item`);

  try {
    const { id } = req.params;
    const {
      name,
      price,
      category,
      is_seasonal,
      is_premium,
      premium_charge,
      image_url,
    } = req.body;

    console.log(`  Menu Item ID: ${id}`);
    console.log(`  Update data:`, {
      name,
      price,
      category,
      is_seasonal,
      is_premium,
      premium_charge,
      image_url,
    });

    // Check if item exists
    const existing = await pool.query(`SELECT * FROM menu_item WHERE id = $1`, [
      id,
    ]);

    if (existing.rowCount === 0) {
      return res.status(404).json({ error: "Menu item not found" });
    }

    // Build dynamic update query based on provided fields
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      // Enforce unique name (case-insensitive) excluding this id
      const dupCheck = await pool.query(
        `SELECT 1 FROM menu_item WHERE LOWER(name) = LOWER($1) AND id <> $2 LIMIT 1`,
        [name, id]
      );
      if (dupCheck.rowCount) {
        return res
          .status(409)
          .json({ error: "A menu item with this name already exists" });
      }

      updates.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (price !== undefined) {
      updates.push(`price = $${paramIndex++}`);
      values.push(price);
    }
    if (category !== undefined) {
      updates.push(`category = $${paramIndex++}`);
      values.push(category);
    }
    if (is_seasonal !== undefined) {
      updates.push(`is_seasonal = $${paramIndex++}`);
      values.push(is_seasonal);
    }
    if (is_premium !== undefined) {
      updates.push(`is_premium = $${paramIndex++}`);
      values.push(is_premium);
    }
    if (premium_charge !== undefined) {
      updates.push(`premium_charge = $${paramIndex++}`);
      values.push(premium_charge);
    }
    if (image_url !== undefined) {
      updates.push(`image_url = $${paramIndex++}`);
      values.push(image_url);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields provided for update" });
    }

    values.push(id);

    const result = await pool.query<MenuItem>(
      `UPDATE menu_item SET ${updates.join(
        ", "
      )} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    console.log(`  [OK] Menu item updated successfully`);
    res.json(result.rows[0]);
  } catch (err) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      return res
        .status(409)
        .json({ error: "A menu item with this name already exists" });
    }
    console.error(`  [ERROR] Error updating menu item:`, err);
    res.status(500).json({ error: "Failed to update menu item" });
  }
});

/**
 * DELETE /api/menu-items/:id
 * Deletes a menu item and its ingredient associations.
 * Requires manager or admin role.
 *
 * @route DELETE /:id
 * @param {string} req.params.id - Menu item ID.
 * @returns {Object} 200 - Success with deleted item.
 * @returns {Object} 404 - Item not found.
 * @returns {Object} 500 - Failed to delete.
 */
router.delete("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query("BEGIN");

    // Delete menu_item references in other tables first (menu_item_ingredient, combo_item)
    await pool.query(
      `DELETE FROM menu_item_ingredient WHERE menu_item_id = $1`,
      [id]
    );

    await pool.query(`DELETE FROM combo_item WHERE menu_item_id = $1`, [id]);

    // Then delete the menu item itself
    const result = await pool.query(
      `DELETE FROM menu_item WHERE id = $1 RETURNING *`,
      [id]
    );

    await pool.query("COMMIT");

    if (!result.rows.length)
      return res.status(404).json({ error: "Item not found" });

    res.json({ success: true, deleted: result.rows[0] });
  } catch (err) {
    await pool.query("ROLLBACK");
    console.error("Error deleting item:", err);
    res.status(500).json({ error: "Failed to delete item" });
  }
});

/**
 * PATCH /api/menu-items/:id/ingredients
 * Updates the ingredients linked to a menu item.
 * Can add, update, or remove (quantity=0) ingredient associations.
 * Requires manager or admin role.
 *
 * @route PATCH /:id/ingredients
 * @param {string} req.params.id - Menu item ID.
 * @param {Object} req.body - Request body.
 * @param {Array} req.body.ingredients - Array of ingredient objects.
 * @param {string} req.body.ingredients[].name - Ingredient name.
 * @param {number} req.body.ingredients[].quantity - Quantity needed (0 to remove).
 * @param {string} [req.body.ingredients[].unit] - Unit of measurement.
 * @param {string} [req.body.ingredients[].category] - Ingredient category.
 * @param {number} [req.body.ingredients[].reorder_threshold] - Restock threshold.
 * @returns {Object} 200 - Success confirmation.
 * @returns {Object} 400 - Invalid format.
 * @returns {Object} 500 - Failed to update.
 */
router.patch(
  "/:id/ingredients",
  requireAuth(["manager", "admin"]),
  async (req, res) => {
    const menuItemId = req.params.id;
    const { ingredients } = req.body;

    if (!Array.isArray(ingredients)) {
      return res
        .status(400)
        .json({ error: "Invalid format — ingredients must be an array" });
    }

    try {
      // Fetch menu item category once to validate ingredient categories
      const menuItemRes = await pool.query(
        `SELECT category FROM menu_item WHERE id = $1 LIMIT 1`,
        [menuItemId]
      );

      if (menuItemRes.rows.length === 0) {
        return res.status(404).json({ error: "Menu item not found" });
      }

      const menuItemCategory = menuItemRes.rows[0].category;

      // for each ingredient in array provided in request body
      for (const ing of ingredients) {
        const { name, quantity, unit, category, reorder_threshold } = ing;

        if (!name || quantity == null) {
          return res
            .status(400)
            .json({ error: "Each ingredient needs name & quantity" });
        }

        // Check if ingredient exists first
        const invRes = await pool.query(
          `SELECT id, category AS inv_category FROM inventory WHERE name = $1 LIMIT 1`,
          [name]
        );

        let inventoryId = invRes.rows[0]?.id;
        let inventoryCategory = invRes.rows[0]?.inv_category || category || "Misc";

        // If quantity specified is 0, remove from menu_item_ingredient
        if (quantity === 0) {
          // inventoryId &&    maybe
          await pool.query(
            `DELETE FROM menu_item_ingredient
             WHERE menu_item_id = $1 AND inventory_id = $2`,
            [menuItemId, inventoryId]
          );
          continue;
        }

        // If ingredient doesn't exist in inventory create it
        if (!inventoryId) {
          const insertInv = await pool.query(
            `INSERT INTO inventory (name, quantity, category, unit, reorder_threshold)
             VALUES ($1, 0, $2, $3, $4)
             RETURNING id`,
            [name, category ?? "Misc", unit ?? "Unit", reorder_threshold ?? 0] // ?? for defaults in case not provided
          );
          inventoryId = insertInv.rows[0].id;
          inventoryCategory = category ?? "Misc";
        } else {
          // Refresh category from DB to ensure we validate against actual category
          const invCategoryRes = await pool.query(
            `SELECT category FROM inventory WHERE id = $1`,
            [inventoryId]
          );
          inventoryCategory = invCategoryRes.rows[0]?.category || inventoryCategory;
        }

        // Block linking drink ingredients to non-drink menu items
        if (menuItemCategory !== "drink" && inventoryCategory === "drink") {
          return res.status(400).json({
            error:
              "Drink ingredients cannot be assigned to non-drink menu items. Please select a non-drink inventory item.",
          });
        }

        // Check if ingredient already linked to menu item (in menu_item_ingredient)
        const linkRes = await pool.query(
          `SELECT id FROM menu_item_ingredient
           WHERE menu_item_id = $1 AND inventory_id = $2`,
          [menuItemId, inventoryId]
        );

        if (linkRes.rows.length > 0) {
          // Update the ingredient quantity only
          await pool.query(
            `UPDATE menu_item_ingredient
             SET quantity = $1
             WHERE menu_item_id = $2 AND inventory_id = $3`,
            [quantity, menuItemId, inventoryId]
          );
        } else {
          // Get "unit" from inventory, that will be our unit in menu_item_ingredient too
          const unitRes = await pool.query(
            `SELECT unit FROM inventory WHERE id = $1`,
            [inventoryId]
          );
          const invUnit = unitRes.rows[0].unit;

          // Create the ingredient link
          await pool.query(
            `INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit)
             VALUES ($1, $2, $3, $4)`,
            [menuItemId, inventoryId, quantity, invUnit]
          );
        }
      }

      res.json({ success: true });
    } catch (err) {
      console.error("Error updating ingredients:", err);
      res.status(500).json({ error: "Failed to update ingredients" });
    }
  }
);

/**
 * GET /api/menu-items/:id/ingredients
 * Retrieves all ingredients linked to a menu item.
 * Public endpoint (no auth required).
 *
 * @route GET /:id/ingredients
 * @param {string} req.params.id - Menu item ID.
 * @returns {Array} 200 - Array of ingredient objects with name, category, unit, threshold, quantity.
 * @returns {Object} 500 - Failed to fetch ingredients.
 */
router.get("/:id/ingredients", async (req, res) => {
  const menuItemId = req.params.id;

  try {
    const result = await pool.query(
      `
      SELECT
        i.name,
        i.category,
        i.unit,
        i.reorder_threshold,
        mii.quantity
      FROM menu_item_ingredient mii
      JOIN inventory i ON mii.inventory_id = i.id
      WHERE mii.menu_item_id = $1
      `,
      [menuItemId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching ingredients:", err);
    res.status(500).json({ error: "Failed to fetch ingredients" });
  }
});

export default router;

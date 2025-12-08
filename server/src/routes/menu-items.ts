import express from "express";
import pool from "../db.js";
import { MenuItem } from "../types.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Get all menu items (public - no auth required)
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

// Get menu item by ID (public - no auth required)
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

////// MANAGER/ADMIN FUNCTIONS

// Add item
router.post("/", requireAuth(["manager", "admin"]), async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      availability,
      start_date,
      end_date,
      is_premium,
      premium_charge,
    } = req.body;

    let result;

    if (!start_date || !end_date) {
      // Use database defaults if either date isn't selected
      result = await pool.query(
        `INSERT INTO menu_item (name, category, price, availability, is_premium, premium_charge)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          name,
          category,
          price,
          availability ?? true,
          is_premium ?? false,
          premium_charge,
        ]
      );
    } else {
      // Use provided values
      result = await pool.query(
        `INSERT INTO menu_item (
           name, category, price, availability, start_date, end_date, is_premium, premium_charge
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          name,
          category,
          price,
          availability ?? true,
          start_date,
          end_date,
          is_premium ?? false,
          premium_charge,
        ]
      );
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error adding menu item:", err);
    res.status(500).json({ error: "Failed to add menu item" });
  }
});

// Update price,  (notice PATCH bc we're updating)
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

// Full update of menu item (manager/admin only)
router.put("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MENU] Full update menu item`);

  try {
    const { id } = req.params;
    const {
      name,
      price,
      category,
      start_date,
      end_date,
      is_premium,
      premium_charge,
    } = req.body;

    console.log(`  Menu Item ID: ${id}`);
    console.log(`  Update data:`, {
      name,
      price,
      category,
      start_date,
      end_date,
      is_premium,
      premium_charge,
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
    if (start_date !== undefined) {
      updates.push(`start_date = $${paramIndex++}`);
      values.push(start_date || null); // null allowed
    }
    if (end_date !== undefined) {
      updates.push(`end_date = $${paramIndex++}`);
      values.push(end_date || null);
    }
    if (is_premium !== undefined) {
      updates.push(`is_premium = $${paramIndex++}`);
      values.push(is_premium);
    }
    if (premium_charge !== undefined) {
      updates.push(`premium_charge = $${paramIndex++}`);
      values.push(premium_charge);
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
    console.error(`  [ERROR] Error updating menu item:`, err);
    res.status(500).json({ error: "Failed to update menu item" });
  }
});

// Delete item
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

// Edit ingredients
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
          `SELECT id FROM inventory WHERE name = $1 LIMIT 1`,
          [name]
        );

        let inventoryId = invRes.rows[0]?.id;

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

// Get ingredients for a specific menu item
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

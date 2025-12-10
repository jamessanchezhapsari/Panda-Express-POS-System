import express from "express";
import pool from "../db.js";
import { InventoryItem, InventoryRestock } from "../types.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastInventoryUpdate } from "../ws.js";

const router = express.Router();

// Get all inventory items (public for menu display)
router.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [INVENTORY] Get all inventory items`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<InventoryItem>("SELECT * FROM inventory");
    console.log(`  [OK] Query successful`);
    console.log(`  Items found: ${result.rows.length}`);
    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching inventory items:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch inventory items" });
  }
});

// Get inventory item by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query<InventoryItem>(
      "SELECT * FROM inventory WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Inventory item not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error fetching inventory item:", err);
    res.status(500).json({ error: "Failed to fetch inventory item" });
  }
});

// add item (manager/admin only)
router.post("/", requireAuth(["manager", "admin"]), async (req, res) => {
  const { name, quantity, category, unit, reorder_threshold, availability } =
    req.body;

  if (
    !name ||
    quantity === undefined ||
    !category ||
    !unit ||
    reorder_threshold === undefined
  ) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO inventory (name, quantity, category, unit, reorder_threshold, availability)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
      [name, quantity, category, unit, reorder_threshold, availability ?? true]
    );

    // Broadcast inventory update to all connected clients
    broadcastInventoryUpdate();

    res.status(201).json(result.rows[0] as InventoryItem);
  } catch (err) {
    console.error("Error inserting inventory:", err);
    res.status(500).json({ error: "Failed to add inventory item" });
  }
});

// update quantity. This also updates the inventory_restock table (manager/admin only)
router.patch(
  "/:id/quantity",
  requireAuth(["manager", "admin"]),
  async (req, res) => {
    const id = req.params.id;
    const { quantity } = req.body;

    if (quantity === undefined) {
      return res.status(400).json({ error: "Quantity is required" });
    }

    try {
      // Get current ingredient quantity
      const existing = await pool.query(
        `SELECT quantity FROM inventory WHERE id = $1`,
        [id]
      );

      if (existing.rowCount === 0) {
        return res.status(404).json({ error: "Inventory item not found" });
      }

      // We're only updating inventory_restock if we're INCREASING quantity
      const oldQty = Number(existing.rows[0].quantity);
      const newQty = Number(quantity);
      const diff = newQty - oldQty;

      // Update inventory quantity
      const result = await pool.query(
        `UPDATE inventory SET quantity = $1 WHERE id = $2 RETURNING *`,
        [newQty, id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Inventory item not found" });
      }

      // Possibly update inventory_restock
      if (diff > 0) {
        await pool.query(
          `INSERT INTO inventory_restock (inventory_id, quantity, restock_timestamp)
                 VALUES ($1, $2, CURRENT_TIMESTAMP(0))`,
          [id, diff]
        );
      }

      // Broadcast inventory update to all connected clients
      broadcastInventoryUpdate();

      res.json(result.rows[0] as InventoryItem);
    } catch (err) {
      console.error("Error updating quantity and restock history:", err);
      res.status(500).json({ error: "Failed to update quantity" });
    }
  }
);

// Full update of inventory item (manager/admin only)
router.put("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [INVENTORY] Full update inventory item`);

  const { id } = req.params;
  const { name, quantity, category, unit, reorder_threshold, availability } =
    req.body;

  console.log(`  Inventory ID: ${id}`);
  console.log(`  Update data:`, {
    name,
    quantity,
    category,
    unit,
    reorder_threshold,
    availability,
  });

  try {
    // Check if item exists
    const existing = await pool.query(`SELECT * FROM inventory WHERE id = $1`, [
      id,
    ]);

    if (existing.rowCount === 0) {
      return res.status(404).json({ error: "Inventory item not found" });
    }

    // Build dynamic update query based on provided fields
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (quantity !== undefined) {
      updates.push(`quantity = $${paramIndex++}`);
      values.push(quantity);
    }
    if (category !== undefined) {
      updates.push(`category = $${paramIndex++}`);
      values.push(category);
    }
    if (unit !== undefined) {
      updates.push(`unit = $${paramIndex++}`);
      values.push(unit);
    }
    if (reorder_threshold !== undefined) {
      updates.push(`reorder_threshold = $${paramIndex++}`);
      values.push(reorder_threshold);
    }
    if (availability !== undefined) {
      updates.push(`availability = $${paramIndex++}`);
      values.push(availability);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields provided for update" });
    }

    values.push(id);

    const result = await pool.query(
      `UPDATE inventory SET ${updates.join(
        ", "
      )} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    // Broadcast inventory update to all connected clients
    broadcastInventoryUpdate();

    console.log(`  [OK] Inventory item updated successfully`);
    res.json(result.rows[0] as InventoryItem);
  } catch (err) {
    console.error(`  [ERROR] Error updating inventory item:`, err);
    res.status(500).json({ error: "Failed to update inventory item" });
  }
});

// delete item (manager/admin only)
router.delete("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const id = req.params.id;

  try {
    const result = await pool.query(
      `DELETE FROM inventory WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Inventory item not found" });
    }

    // Broadcast inventory update to all connected clients
    broadcastInventoryUpdate();

    res.json({ success: true });
  } catch (err) {
    console.error("Error deleting inventory item:", err);
    res.status(500).json({ error: "Failed to delete inventory item" });
  }
});

// Get restock history, show :limit latest
router.get("/restock-history/:limit", async (req, res) => {
  try {
    const limit = parseInt(req.params.limit);

    const result = await pool.query<InventoryRestock>(
      `SELECT * FROM inventory_restock
         ORDER BY restock_timestamp DESC
         LIMIT $1`,
      [limit]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching restock history", error);
    res.status(500).json({ error: "Failed to fetch restock history" });
  }
});

export default router;

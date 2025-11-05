import express from "express";
import pool from "../db.js";
import { MenuItem } from "../types.js";

const router = express.Router();

// Get all menu items
router.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [MENU] Get all menu items`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<MenuItem>("SELECT * FROM menu_item");
    console.log(`  [OK] Query successful`);
    console.log(`  Items found: ${result.rows.length}`);

    res.json(result.rows[0]);
  } catch (err) {
    console.error(`  [ERROR] Error fetching menu item:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch menu item" });
  }
});

// Get menu item by ID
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

export default router;

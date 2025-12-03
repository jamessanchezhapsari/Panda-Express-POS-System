import express from "express";
import pool from "../db.js";

const router = express.Router();

interface ComboType {
  id: number;
  name: string;
  num_entrees: number;
  num_sides: number;
  base_price: number;
}

// Get all combo types
router.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [COMBO] Get all combo types`);

  try {
    console.log(`  Querying database...`);
    const result = await pool.query<ComboType>(
      "SELECT * FROM combo_type ORDER BY id"
    );

    console.log(`  [OK] Query successful`);
    console.log(`  Combo types found: ${result.rows.length}`);

    if (result.rows.length > 0) {
      console.log(`  Combo types:`);
      result.rows.forEach((combo) => {
        console.log(
          `    - ${combo.name}: ${combo.num_entrees} entrees, ${combo.num_sides} sides, $${combo.base_price}`
        );
      });
    }

    res.json(result.rows);
  } catch (err) {
    console.error(`  [ERROR] Error fetching combo types:`, err);
    console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
    res.status(500).json({ error: "Failed to fetch combo types" });
  }
});

export default router;

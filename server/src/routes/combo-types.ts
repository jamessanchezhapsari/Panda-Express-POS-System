/**
 * @fileoverview Combo type routes.
 * Provides combo meal configuration data (Bowl, Plate, Bigger Plate, etc.).
 * @module routes/combo-types
 */

import express from "express";
import pool from "../db.js";

const router = express.Router();

/**
 * Combo type configuration.
 * @interface ComboType
 */
interface ComboType {
  /** Unique combo type identifier */
  id: number;
  /** Display name (e.g., "Bowl", "Plate") */
  name: string;
  /** Number of entrees allowed in combo */
  num_entrees: number;
  /** Number of sides allowed in combo */
  num_sides: number;
  /** Base price before premium charges */
  base_price: number;
}

/**
 * GET /api/combo-types
 * Retrieves all combo types with their configurations.
 * Public endpoint (no auth required).
 *
 * @route GET /
 * @returns {Array<ComboType>} 200 - Array of combo types.
 * @returns {Object} 500 - Failed to fetch combo types.
 */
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

/**
 * @fileoverview Premium entree settings management routes.
 * Allows managers to configure which entrees are premium and their extra charges.
 * @module routes/premiumSettings
 */

import express, { Request, Response } from "express";
import pool from "../db.js";
import { MenuItem } from "../types.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/premium-settings
 * Get all premium menu items with their charges
 * Manager-only endpoint
 */
router.get(
  "/",
  requireAuth(["manager", "admin"]),
  async (req: Request, res: Response) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [PREMIUM] Get all premium settings`);

    try {
      console.log(`  Querying database for premium items...`);
      const result = await pool.query<MenuItem>(
        `SELECT id, name, category, price, is_premium, premium_charge, availability
       FROM menu_item
       WHERE is_premium = TRUE
       ORDER BY category, name`
      );

      console.log(`  [OK] Query successful`);
      console.log(`  Premium items found: ${result.rows.length}`);

      res.json(result.rows);
    } catch (err) {
      console.error(`  [ERROR] Error fetching premium settings:`, err);
      console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
      res.status(500).json({ error: "Failed to fetch premium settings" });
    }
  }
);

/**
 * GET /api/premium-settings/items
 * Get all entrees (premium and non-premium) for management UI
 * Manager-only endpoint
 */
router.get(
  "/items",
  requireAuth(["manager", "admin"]),
  async (req: Request, res: Response) => {
    const timestamp = new Date().toISOString();
    console.log(
      `\n[${timestamp}] [PREMIUM] Get all entrees for premium management`
    );

    try {
      console.log(`  Querying database for all entrees...`);
      const result = await pool.query<MenuItem>(
        `SELECT id, name, category, price, is_premium, premium_charge, availability
       FROM menu_item
       WHERE category = 'entree'
       ORDER BY name`
      );

      console.log(`  [OK] Query successful`);
      console.log(`  Entrees found: ${result.rows.length}`);

      res.json(result.rows);
    } catch (err) {
      console.error(`  [ERROR] Error fetching entrees:`, err);
      console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
      res.status(500).json({ error: "Failed to fetch entrees" });
    }
  }
);

/**
 * PATCH /api/premium-settings/:id
 * Update premium status and/or premium charge for a menu item
 * Manager-only endpoint
 */
router.patch(
  "/:id",
  requireAuth(["manager", "admin"]),
  async (req: Request, res: Response) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [PREMIUM] Update premium settings for item`);

    try {
      const { id } = req.params;
      const { is_premium, premium_charge } = req.body;

      console.log(`  Item ID: ${id}`);
      console.log(`  Is Premium: ${is_premium}`);
      console.log(`  Premium Charge: ${premium_charge}`);

      // Validate inputs
      if (typeof is_premium !== "boolean" && premium_charge === undefined) {
        console.log(`  [FAIL] No valid fields to update`);
        return res.status(400).json({
          error: "Must provide is_premium (boolean) or premium_charge (number)",
        });
      }

      if (premium_charge !== undefined) {
        const charge = parseFloat(premium_charge);
        if (isNaN(charge) || charge < 0 || charge > 10) {
          console.log(`  [FAIL] Invalid premium charge: ${premium_charge}`);
          return res.status(400).json({
            error: "Premium charge must be a number between 0 and 10",
          });
        }
      }

      // Check if item exists and is an entree
      console.log(`  Checking if item exists...`);
      const checkResult = await pool.query<MenuItem>(
        "SELECT id, name, category FROM menu_item WHERE id = $1",
        [id]
      );

      if (checkResult.rows.length === 0) {
        console.log(`  [FAIL] Menu item not found`);
        return res.status(404).json({ error: "Menu item not found" });
      }

      const item = checkResult.rows[0];

      // Only entrees can be premium
      if (item.category !== "entree") {
        console.log(`  [FAIL] Item is not an entree: ${item.category}`);
        return res.status(400).json({
          error: "Only entrees can be marked as premium",
        });
      }

      // Build update query dynamically
      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (typeof is_premium === "boolean") {
        updates.push(`is_premium = $${paramCount}`);
        values.push(is_premium);
        paramCount++;
      }

      if (premium_charge !== undefined) {
        updates.push(`premium_charge = $${paramCount}`);
        values.push(parseFloat(premium_charge));
        paramCount++;
      }

      values.push(id);

      console.log(`  Updating database...`);
      const updateQuery = `
      UPDATE menu_item
      SET ${updates.join(", ")}
      WHERE id = $${paramCount}
      RETURNING *
    `;

      const result = await pool.query<MenuItem>(updateQuery, values);

      console.log(`  [OK] Update successful`);
      console.log(`  Updated item: ${result.rows[0].name}`);
      console.log(`  New premium status: ${result.rows[0].is_premium}`);
      console.log(`  New premium charge: ${result.rows[0].premium_charge}`);

      res.json(result.rows[0]);
    } catch (err) {
      console.error(`  [ERROR] Error updating premium settings:`, err);
      console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
      res.status(500).json({ error: "Failed to update premium settings" });
    }
  }
);

/**
 * PATCH /api/premium-settings/bulk
 * Bulk update premium status for multiple items
 * Manager-only endpoint
 */
router.patch(
  "/bulk/update",
  requireAuth(["manager", "admin"]),
  async (req: Request, res: Response) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] [PREMIUM] Bulk update premium settings`);

    const client = await pool.connect();

    try {
      const { updates } = req.body;

      if (!Array.isArray(updates) || updates.length === 0) {
        console.log(`  [FAIL] Invalid updates array`);
        return res.status(400).json({
          error: "Must provide an array of updates",
        });
      }

      console.log(`  Number of items to update: ${updates.length}`);

      await client.query("BEGIN");

      const results: MenuItem[] = [];

      for (const update of updates) {
        const { id, is_premium, premium_charge } = update;

        if (!id) {
          continue; // Skip invalid entries
        }

        const updateFields: string[] = [];
        const values: any[] = [];
        let paramCount = 1;

        if (typeof is_premium === "boolean") {
          updateFields.push(`is_premium = $${paramCount}`);
          values.push(is_premium);
          paramCount++;
        }

        if (premium_charge !== undefined) {
          const charge = parseFloat(premium_charge);
          if (!isNaN(charge) && charge >= 0 && charge <= 10) {
            updateFields.push(`premium_charge = $${paramCount}`);
            values.push(charge);
            paramCount++;
          }
        }

        if (updateFields.length > 0) {
          values.push(id);
          const query = `
          UPDATE menu_item
          SET ${updateFields.join(", ")}
          WHERE id = $${paramCount} AND category = 'entree'
          RETURNING *
        `;
          const result = await client.query<MenuItem>(query, values);
          if (result.rows.length > 0) {
            results.push(result.rows[0]);
          }
        }
      }

      await client.query("COMMIT");

      console.log(`  [OK] Bulk update successful`);
      console.log(`  Items updated: ${results.length}`);

      res.json({
        success: true,
        updated: results.length,
        items: results,
      });
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`  [ERROR] Error in bulk update:`, err);
      console.error(`  Stack:`, err instanceof Error ? err.stack : "N/A");
      res.status(500).json({ error: "Failed to perform bulk update" });
    } finally {
      client.release();
    }
  }
);

export default router;

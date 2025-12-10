/**
 * @fileoverview Kitchen display status routes.
 * Manages kitchen display lock/unlock status and heartbeat monitoring.
 * @module routes/kitchen-status
 */

import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastKitchenStatus } from "../ws.js";

const r = Router();

/**
 * GET /api/kitchen-status
 * Retrieves the current kitchen display status.
 * Auto-creates the status record if it doesn't exist.
 * Public endpoint used by kitchen displays.
 *
 * @route GET /
 * @returns {Object} 200 - Kitchen status object with id, status, last_ping, timestamps.
 * @returns {Object} 404 - Kitchen status not found.
 * @returns {Object} 500 - Failed to fetch status.
 */
r.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [KITCHEN-STATUS] Fetching kitchen status`);

  try {
    const result = await pool.query(
      `SELECT id, status, last_ping, created_at, updated_at
       FROM kitchen_status
       WHERE id = 1`
    );

    if (result.rows.length === 0) {
      // Auto-create if not exists
      const createResult = await pool.query(
        `INSERT INTO kitchen_status (id, status)
         VALUES (1, 'active')
         ON CONFLICT (id) DO NOTHING
         RETURNING id, status, last_ping, created_at, updated_at`
      );

      if (createResult.rows.length > 0) {
        console.log(`  Auto-created kitchen status record`);
        res.json(createResult.rows[0]);
        return;
      }

      // Try fetching again after insert attempt
      const refetchResult = await pool.query(
        `SELECT id, status, last_ping, created_at, updated_at
         FROM kitchen_status
         WHERE id = 1`
      );

      if (refetchResult.rows.length > 0) {
        res.json(refetchResult.rows[0]);
        return;
      }

      console.log(`  Kitchen status not found`);
      return res.status(404).json({ error: "Kitchen status not found" });
    }

    console.log(`  Kitchen status: ${result.rows[0].status}`);
    res.json(result.rows[0]);
  } catch (error) {
    console.error(`  [ERROR] Failed to fetch kitchen status:`, error);
    res.status(500).json({ error: "Failed to fetch kitchen status" });
  }
});

/**
 * PATCH /api/kitchen-status/status
 * Updates the kitchen display status. Requires manager or admin role.
 *
 * @route PATCH /status
 * @param {Object} req.body - Request body.
 * @param {string} req.body.status - New status (active|locked|maintenance|offline).
 * @returns {Object} 200 - Updated kitchen status.
 * @returns {Object} 400 - Invalid status value.
 * @returns {Object} 404 - Kitchen status not found.
 * @returns {Object} 500 - Failed to update status.
 */
r.patch("/status", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  const { status } = req.body;
  console.log(
    `\n[${timestamp}] [KITCHEN-STATUS] Updating kitchen status to ${status}`
  );

  try {
    const validStatuses = ["active", "locked", "maintenance", "offline"];
    if (!validStatuses.includes(status)) {
      console.log(`  [FAIL] Invalid status: ${status}`);
      return res
        .status(400)
        .json({ error: `Status must be one of: ${validStatuses.join(", ")}` });
    }

    const result = await pool.query(
      `UPDATE kitchen_status
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING id, status, last_ping, created_at, updated_at`,
      [status]
    );

    if (result.rows.length === 0) {
      console.log(`  Kitchen status record not found`);
      return res.status(404).json({ error: "Kitchen status not found" });
    }

    console.log(`  [OK] Kitchen status updated to ${status}`);

    // Broadcast kitchen status update to all connected clients
    await broadcastKitchenStatus();

    res.json(result.rows[0]);
  } catch (error) {
    console.error(`  [ERROR] Failed to update kitchen status:`, error);
    res.status(500).json({ error: "Failed to update kitchen status" });
  }
});

/**
 * POST /api/kitchen-status/heartbeat
 * Records a heartbeat from the kitchen display.
 * Returns current status so display knows if it should lock.
 * Public endpoint.
 *
 * @route POST /heartbeat
 * @returns {Object} 200 - Current status { status: string }.
 * @returns {Object} 404 - Kitchen status not found.
 * @returns {Object} 500 - Failed to record heartbeat.
 */
r.post("/heartbeat", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [KITCHEN-STATUS] Heartbeat received`);

  try {
    const result = await pool.query(
      `UPDATE kitchen_status
       SET last_ping = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING id, status`,
      []
    );

    if (result.rows.length === 0) {
      console.log(`  Kitchen status record not found`);
      return res.status(404).json({ error: "Kitchen status not found" });
    }

    console.log(`  [OK] Heartbeat recorded, status: ${result.rows[0].status}`);
    // Return current status so kitchen display knows if it should lock itself
    res.json({ status: result.rows[0].status });
  } catch (error) {
    console.error(`  [ERROR] Failed to record heartbeat:`, error);
    res.status(500).json({ error: "Failed to record heartbeat" });
  }
});

export default r;

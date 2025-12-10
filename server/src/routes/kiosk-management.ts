/**
 * @fileoverview Kiosk management routes for administrators.
 * Handles CRUD operations for kiosks and status monitoring.
 * @module routes/kiosk-management
 */

import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { broadcastKioskStatus } from "../ws.js";

const r = Router();

/**
 * GET /api/kiosk-management
 * Retrieves all kiosks. Requires manager or admin role.
 *
 * @route GET /
 * @returns {Array} 200 - Array of all kiosks.
 * @returns {Object} 500 - Failed to fetch kiosks.
 */
r.get("/", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Fetching all kiosks`);

  try {
    const result = await pool.query(
      `SELECT id, name, location, status, last_ping, created_at, updated_at
       FROM kiosk
       ORDER BY id`
    );

    console.log(`  Found ${result.rows.length} kiosks`);
    res.json(result.rows);
  } catch (error) {
    console.error(`  [ERROR] Failed to fetch kiosks:`, error);
    res.status(500).json({ error: "Failed to fetch kiosks" });
  }
});

/**
 * GET /api/kiosk-management/:id
 * Retrieves a single kiosk by ID. Requires manager or admin role.
 *
 * @route GET /:id
 * @param {string} req.params.id - Kiosk ID.
 * @returns {Object} 200 - Kiosk object.
 * @returns {Object} 404 - Kiosk not found.
 * @returns {Object} 500 - Failed to fetch kiosk.
 */
r.get("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  const { id } = req.params;
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Fetching kiosk ${id}`);

  try {
    const result = await pool.query(
      `SELECT id, name, location, status, last_ping, created_at, updated_at
       FROM kiosk
       WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      console.log(`  Kiosk ${id} not found`);
      return res.status(404).json({ error: "Kiosk not found" });
    }

    console.log(`  Found kiosk: ${result.rows[0].name}`);
    res.json(result.rows[0]);
  } catch (error) {
    console.error(`  [ERROR] Failed to fetch kiosk:`, error);
    res.status(500).json({ error: "Failed to fetch kiosk" });
  }
});

/**
 * POST /api/kiosk-management
 * Creates a new kiosk. Requires manager or admin role.
 *
 * @route POST /
 * @param {Object} req.body - Kiosk data.
 * @param {string} req.body.name - Kiosk name (required).
 * @param {string} [req.body.location] - Kiosk location.
 * @param {string} [req.body.status='active'] - Initial status.
 * @returns {Object} 201 - Created kiosk.
 * @returns {Object} 400 - Missing name or invalid status.
 * @returns {Object} 500 - Failed to create kiosk.
 */
r.post("/", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Creating new kiosk`);

  try {
    const { name, location, status = "active" } = req.body;

    if (!name) {
      console.log(`  [FAIL] Missing required field: name`);
      return res.status(400).json({ error: "Name is required" });
    }

    const validStatuses = ["active", "locked", "maintenance", "offline"];
    if (!validStatuses.includes(status)) {
      console.log(`  [FAIL] Invalid status: ${status}`);
      return res
        .status(400)
        .json({ error: `Status must be one of: ${validStatuses.join(", ")}` });
    }

    const result = await pool.query(
      `INSERT INTO kiosk (name, location, status)
       VALUES ($1, $2, $3)
       RETURNING id, name, location, status, last_ping, created_at, updated_at`,
      [name, location || null, status]
    );

    console.log(
      `  [OK] Created kiosk: ${result.rows[0].name} (ID: ${result.rows[0].id})`
    );

    // Broadcast kiosk status update to all connected clients
    await broadcastKioskStatus();

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(`  [ERROR] Failed to create kiosk:`, error);
    res.status(500).json({ error: "Failed to create kiosk" });
  }
});

/**
 * PATCH /api/kiosk-management/:id/status
 * Updates a kiosk's status. Requires manager or admin role.
 *
 * @route PATCH /:id/status
 * @param {string} req.params.id - Kiosk ID.
 * @param {Object} req.body - Status update.
 * @param {string} req.body.status - New status (active|locked|maintenance|offline).
 * @returns {Object} 200 - Updated kiosk.
 * @returns {Object} 400 - Invalid status.
 * @returns {Object} 404 - Kiosk not found.
 * @returns {Object} 500 - Failed to update.
 */
r.patch("/:id/status", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  const { id } = req.params;
  const { status } = req.body;
  console.log(
    `\n[${timestamp}] [KIOSK-MGMT] Updating kiosk ${id} status to ${status}`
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
      `UPDATE kiosk
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, name, location, status, last_ping, created_at, updated_at`,
      [status, id]
    );

    if (result.rows.length === 0) {
      console.log(`  Kiosk ${id} not found`);
      return res.status(404).json({ error: "Kiosk not found" });
    }

    console.log(
      `  [OK] Kiosk ${result.rows[0].name} status updated to ${status}`
    );

    // Broadcast kiosk status update to all connected clients
    await broadcastKioskStatus();

    res.json(result.rows[0]);
  } catch (error) {
    console.error(`  [ERROR] Failed to update kiosk status:`, error);
    res.status(500).json({ error: "Failed to update kiosk status" });
  }
});

/**
 * PATCH /api/kiosk-management/:id
 * Updates kiosk details. Requires manager or admin role.
 *
 * @route PATCH /:id
 * @param {string} req.params.id - Kiosk ID.
 * @param {Object} req.body - Fields to update.
 * @param {string} [req.body.name] - Kiosk name.
 * @param {string} [req.body.location] - Kiosk location.
 * @param {string} [req.body.status] - Kiosk status.
 * @returns {Object} 200 - Updated kiosk.
 * @returns {Object} 400 - Invalid status or no fields to update.
 * @returns {Object} 404 - Kiosk not found.
 * @returns {Object} 500 - Failed to update.
 */
r.patch("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  const { id } = req.params;
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Updating kiosk ${id}`);

  try {
    const { name, location, status } = req.body;

    // Build dynamic update query
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (location !== undefined) {
      updates.push(`location = $${paramCount++}`);
      values.push(location);
    }
    if (status !== undefined) {
      const validStatuses = ["active", "locked", "maintenance", "offline"];
      if (!validStatuses.includes(status)) {
        console.log(`  [FAIL] Invalid status: ${status}`);
        return res
          .status(400)
          .json({
            error: `Status must be one of: ${validStatuses.join(", ")}`,
          });
      }
      updates.push(`status = $${paramCount++}`);
      values.push(status);
    }

    if (updates.length === 0) {
      console.log(`  [FAIL] No fields to update`);
      return res.status(400).json({ error: "No fields to update" });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE kiosk
       SET ${updates.join(", ")}
       WHERE id = $${paramCount}
       RETURNING id, name, location, status, last_ping, created_at, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      console.log(`  Kiosk ${id} not found`);
      return res.status(404).json({ error: "Kiosk not found" });
    }

    console.log(`  [OK] Kiosk ${result.rows[0].name} updated`);
    res.json(result.rows[0]);
  } catch (error) {
    console.error(`  [ERROR] Failed to update kiosk:`, error);
    res.status(500).json({ error: "Failed to update kiosk" });
  }
});

/**
 * DELETE /api/kiosk-management/:id
 * Deletes a kiosk. Requires manager or admin role.
 *
 * @route DELETE /:id
 * @param {string} req.params.id - Kiosk ID.
 * @returns {Object} 200 - Deletion confirmation with kiosk info.
 * @returns {Object} 404 - Kiosk not found.
 * @returns {Object} 500 - Failed to delete.
 */
r.delete("/:id", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  const { id } = req.params;
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Deleting kiosk ${id}`);

  try {
    const result = await pool.query(
      `DELETE FROM kiosk WHERE id = $1 RETURNING id, name`,
      [id]
    );

    if (result.rows.length === 0) {
      console.log(`  Kiosk ${id} not found`);
      return res.status(404).json({ error: "Kiosk not found" });
    }

    console.log(`  [OK] Kiosk ${result.rows[0].name} deleted`);

    // Broadcast kiosk status update to all connected clients
    await broadcastKioskStatus();

    res.json({ message: "Kiosk deleted", kiosk: result.rows[0] });
  } catch (error) {
    console.error(`  [ERROR] Failed to delete kiosk:`, error);
    res.status(500).json({ error: "Failed to delete kiosk" });
  }
});

/**
 * POST /api/kiosk-management/:id/heartbeat
 * Records a heartbeat from a kiosk device.
 * Public endpoint used by kiosk devices.
 *
 * @route POST /:id/heartbeat
 * @param {string} req.params.id - Kiosk ID.
 * @returns {Object} 200 - Current kiosk status.
 * @returns {Object} 404 - Kiosk not found.
 * @returns {Object} 500 - Failed to record heartbeat.
 */
r.post("/:id/heartbeat", async (req, res) => {
  const timestamp = new Date().toISOString();
  const { id } = req.params;
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Heartbeat from kiosk ${id}`);

  try {
    const result = await pool.query(
      `UPDATE kiosk
       SET last_ping = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, name, status`,
      [id]
    );

    if (result.rows.length === 0) {
      console.log(`  Kiosk ${id} not found`);
      return res.status(404).json({ error: "Kiosk not found" });
    }

    console.log(`  [OK] Heartbeat recorded for kiosk ${result.rows[0].name}`);
    // Return current status so kiosk knows if it should lock itself
    res.json({ status: result.rows[0].status });
  } catch (error) {
    console.error(`  [ERROR] Failed to record heartbeat:`, error);
    res.status(500).json({ error: "Failed to record heartbeat" });
  }
});

/**
 * GET /api/kiosk-management/:id/status
 * Gets the current status of a kiosk.
 * Public endpoint for kiosk devices to check if they're locked.
 *
 * @route GET /:id/status
 * @param {string} req.params.id - Kiosk ID.
 * @returns {Object} 200 - { status: string }.
 * @returns {Object} 404 - Kiosk not found.
 * @returns {Object} 500 - Failed to get status.
 */
r.get("/:id/status", async (req, res) => {
  const timestamp = new Date().toISOString();
  const { id } = req.params;
  console.log(`\n[${timestamp}] [KIOSK-MGMT] Status check for kiosk ${id}`);

  try {
    const result = await pool.query(`SELECT status FROM kiosk WHERE id = $1`, [
      id,
    ]);

    if (result.rows.length === 0) {
      console.log(`  Kiosk ${id} not found`);
      return res.status(404).json({ error: "Kiosk not found" });
    }

    console.log(`  Kiosk ${id} status: ${result.rows[0].status}`);
    res.json({ status: result.rows[0].status });
  } catch (error) {
    console.error(`  [ERROR] Failed to get kiosk status:`, error);
    res.status(500).json({ error: "Failed to get kiosk status" });
  }
});

export default r;

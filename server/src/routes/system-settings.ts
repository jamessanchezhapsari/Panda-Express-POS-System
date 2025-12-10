/**
 * @fileoverview System settings routes.
 * Manages application-wide settings like weather location.
 * @module routes/system-settings
 */

import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();

/** @constant {string} Default weather city */
const DEFAULT_WEATHER_CITY = "College Station, TX";
/** @constant {string} Default weather latitude */
const DEFAULT_WEATHER_LAT = "30.6280";
/** @constant {string} Default weather longitude */
const DEFAULT_WEATHER_LON = "-96.3344";

/**
 * Ensures the system_settings table exists and has default values.
 * Called on module load.
 * @async
 * @returns {Promise<void>}
 */
async function ensureSystemSettingsTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert default weather settings if they don't exist
    await pool.query(
      `
      INSERT INTO system_settings (key, value)
      VALUES
        ('weather_city', $1),
        ('weather_lat', $2),
        ('weather_lon', $3)
      ON CONFLICT (key) DO NOTHING
    `,
      [DEFAULT_WEATHER_CITY, DEFAULT_WEATHER_LAT, DEFAULT_WEATHER_LON]
    );
  } catch (error) {
    console.error("Failed to ensure system_settings table:", error);
  }
}

// Ensure table exists on module load
ensureSystemSettingsTable();

/**
 * GET /api/system-settings
 * Retrieves all system settings as a key-value object.
 * Public endpoint (kiosks need to read weather location).
 *
 * @route GET /
 * @returns {Object} 200 - Settings object { weather_city, weather_lat, weather_lon, ... }.
 * @returns {Object} 500 - Failed to fetch settings.
 */
r.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [SYSTEM-SETTINGS] Fetching all settings`);

  try {
    const result = await pool.query(
      `SELECT key, value, updated_at FROM system_settings ORDER BY key`
    );

    // Convert rows to key-value object
    const settings: Record<string, string> = {};
    for (const row of result.rows) {
      settings[row.key] = row.value;
    }

    // Ensure defaults are present
    if (!settings.weather_city) settings.weather_city = DEFAULT_WEATHER_CITY;
    if (!settings.weather_lat) settings.weather_lat = DEFAULT_WEATHER_LAT;
    if (!settings.weather_lon) settings.weather_lon = DEFAULT_WEATHER_LON;

    console.log(`  Found ${result.rows.length} settings`);
    res.json(settings);
  } catch (error) {
    console.error(`  [ERROR] Failed to fetch settings:`, error);
    res.status(500).json({ error: "Failed to fetch system settings" });
  }
});

/**
 * GET /api/system-settings/:key
 * Retrieves a specific setting by key.
 * Public endpoint.
 *
 * @route GET /:key
 * @param {string} req.params.key - Setting key.
 * @returns {Object} 200 - { value: string }.
 * @returns {Object} 404 - Setting not found.
 * @returns {Object} 500 - Failed to fetch setting.
 */
r.get("/:key", async (req, res) => {
  const timestamp = new Date().toISOString();
  const { key } = req.params;
  console.log(`\n[${timestamp}] [SYSTEM-SETTINGS] Fetching setting: ${key}`);

  try {
    const result = await pool.query(
      `SELECT value FROM system_settings WHERE key = $1`,
      [key]
    );

    if (result.rows.length === 0) {
      // Return defaults for known keys
      if (key === "weather_city") {
        return res.json({ value: DEFAULT_WEATHER_CITY });
      }
      if (key === "weather_lat") {
        return res.json({ value: DEFAULT_WEATHER_LAT });
      }
      if (key === "weather_lon") {
        return res.json({ value: DEFAULT_WEATHER_LON });
      }
      console.log(`  Setting ${key} not found`);
      return res.status(404).json({ error: "Setting not found" });
    }

    console.log(`  Found setting: ${key}`);
    res.json({ value: result.rows[0].value });
  } catch (error) {
    console.error(`  [ERROR] Failed to fetch setting:`, error);
    res.status(500).json({ error: "Failed to fetch setting" });
  }
});

/**
 * PATCH /api/system-settings
 * Updates one or more system settings.
 * Requires manager or admin role.
 *
 * @route PATCH /
 * @param {Object} req.body - Key-value pairs to update.
 * @returns {Object} 200 - All settings after update.
 * @returns {Object} 400 - No valid settings to update.
 * @returns {Object} 500 - Failed to update settings.
 */
r.patch("/", requireAuth(["manager", "admin"]), async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [SYSTEM-SETTINGS] Updating settings`);

  try {
    const updates = req.body;

    if (!updates || typeof updates !== "object") {
      return res.status(400).json({ error: "Invalid request body" });
    }

    const allowedKeys = ["weather_city", "weather_lat", "weather_lon"];
    const keys = Object.keys(updates).filter((k) => allowedKeys.includes(k));

    if (keys.length === 0) {
      return res.status(400).json({ error: "No valid settings to update" });
    }

    // Update each setting
    for (const key of keys) {
      await pool.query(
        `INSERT INTO system_settings (key, value, updated_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = CURRENT_TIMESTAMP`,
        [key, updates[key]]
      );
    }

    console.log(`  [OK] Updated settings: ${keys.join(", ")}`);

    // Fetch and return all settings
    const result = await pool.query(
      `SELECT key, value FROM system_settings ORDER BY key`
    );

    const settings: Record<string, string> = {};
    for (const row of result.rows) {
      settings[row.key] = row.value;
    }

    res.json(settings);
  } catch (error) {
    console.error(`  [ERROR] Failed to update settings:`, error);
    res.status(500).json({ error: "Failed to update settings" });
  }
});

/**
 * GET /api/system-settings/geocode/search
 * Searches for cities using OpenStreetMap Nominatim.
 * Used for weather location autocomplete.
 *
 * @route GET /geocode/search
 * @param {string} req.query.q - Search query (min 2 characters).
 * @returns {Array} 200 - Array of { display_name, lat, lon }.
 * @returns {Object} 500 - Geocoding failed.
 */
r.get("/geocode/search", async (req, res) => {
  const timestamp = new Date().toISOString();
  const query = req.query.q as string;
  console.log(`\n[${timestamp}] [SYSTEM-SETTINGS] Geocoding search: ${query}`);

  if (!query || query.length < 2) {
    return res.json([]);
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&limit=5&addressdetails=1`,
      {
        headers: {
          "User-Agent": "PandaExpress-POS/1.0",
        },
      }
    );

    if (!response.ok) {
      throw new Error("Geocoding request failed");
    }

    const data = (await response.json()) as any[];

    // Format results
    const results = data.map((item: any) => {
      const city =
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        item.address?.municipality ||
        item.name;
      const state = item.address?.state;
      const country = item.address?.country;

      let displayName = city;
      if (state) displayName += `, ${state}`;
      if (country && country !== "United States") displayName += `, ${country}`;

      return {
        display_name: displayName,
        lat: item.lat,
        lon: item.lon,
      };
    });

    console.log(`  Found ${results.length} results`);
    res.json(results);
  } catch (error) {
    console.error(`  [ERROR] Geocoding failed:`, error);
    res.status(500).json({ error: "Geocoding failed" });
  }
});

export default r;

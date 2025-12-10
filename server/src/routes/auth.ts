/**
 * @fileoverview Authentication routes for employee login/logout.
 * Handles JWT token generation, session management, and token refresh.
 * @module routes/auth
 */

import { Router } from "express";
import { pool } from "../db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ENV } from "../env.js";

const r = Router();

const ENV_COOKIE_NAME = ENV.COOKIE_NAME;

/**
 * POST /api/auth/login
 * Authenticates an employee using employee ID and password.
 * Sets a session cookie and returns user info with JWT token.
 *
 * @route POST /login
 * @param {Object} req.body - Request body.
 * @param {string|number} req.body.employee_id - Employee's numeric ID.
 * @param {string} req.body.password - Employee's password.
 * @returns {Object} 200 - User object and JWT token.
 * @returns {Object} 400 - Missing required fields.
 * @returns {Object} 401 - Invalid credentials or inactive account.
 * @returns {Object} 500 - Server error.
 */
r.post("/login", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [AUTH] Login attempt`);

  try {
    const { employee_id, password } = req.body ?? {};

    console.log(`  Employee ID: ${employee_id}`);
    console.log(`  Password provided: ${password ? "Yes" : "No"}`);

    if (!employee_id || !password) {
      console.log(`  [FAIL] Missing required fields`);
      return res.status(400).json({ error: "Missing fields" });
    }

    const id = Number(employee_id);
    if (!Number.isInteger(id) || id <= 0) {
      console.log(`  [FAIL] Invalid employee ID format: ${employee_id}`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(`  Querying database for employee ID: ${id}`);
    const q = await pool.query(
      `SELECT id, name, role, password, active
       FROM employee
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    console.log(`  Query returned ${q.rows.length} rows`);

    const u = q.rows[0];
    if (!u) {
      console.log(`  Employee not found`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(`  Employee found: ${u.name}`);
    console.log(`  Role: ${u.role}`);
    console.log(`  Active: ${u.active}`);

    if (!u.active) {
      console.log(`  [FAIL] Employee account is not active`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(`  Verifying password...`);
    // Use bcrypt to compare the password with the hashed password in the database
    const ok = await bcrypt.compare(String(password), u.password);

    if (!ok) {
      console.log(`  [FAIL] Password verification failed`);
      return res.status(401).json({ error: "Invalid credentials" });
    }
    console.log(`  [OK] Password verified`);
    console.log(`  Generating JWT token...`);

    const token = jwt.sign(
      {
        sub: u.id,
        email: `employee${u.id}@example.com`,
        name: u.name,
        role: u.role,
      },
      ENV.AUTH_SECRET,
      { expiresIn: "15m" } // 15-minute session timeout for security
    );

    console.log(`  [OK] Token generated (15-minute expiry)`);
    console.log(`  Setting cookie: ${ENV_COOKIE_NAME}`);
    console.log(`  Cookie secure: ${ENV.COOKIE_SECURE}`);
    console.log(`  Environment: ${process.env.NODE_ENV || "development"}`);

    // Cookie settings for cross-origin requests (Render deployment)
    // sameSite: "none" required for cross-origin, must be secure in production
    res.cookie(ENV_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: ENV.COOKIE_SECURE ? "none" : "lax", // "none" for cross-origin in production
      secure: ENV.COOKIE_SECURE,
      maxAge: 15 * 60 * 1000, // 15 minutes in milliseconds
    });

    console.log(`  [SUCCESS] Login successful for employee: ${u.name}`);

    res.json({
      user: {
        user_id: u.id,
        employee_id: u.id,
        email: `employee${u.id}@example.com`,
        full_name: u.name,
        role: u.role,
      },
      token: token, // Return token for localStorage-based auth (cross-origin)
    });
  } catch (error) {
    console.error(`  [ERROR] Login error:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * POST /api/auth/logout
 * Logs out the current user by clearing the session cookie.
 *
 * @route POST /logout
 * @returns {Object} 200 - Success confirmation { ok: true }.
 */
r.post("/logout", (_req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [AUTH] Logout request`);

  res.clearCookie(ENV_COOKIE_NAME, {
    httpOnly: true,
    sameSite: ENV.COOKIE_SECURE ? "none" : "lax",
    secure: ENV.COOKIE_SECURE,
  });

  console.log(`  [OK] Cookie cleared: ${ENV_COOKIE_NAME}`);
  console.log(`  [SUCCESS] Logout successful`);

  res.json({ ok: true });
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's information.
 * Checks cookie first, then Authorization header for token.
 *
 * @route GET /me
 * @returns {Object} 200 - Current user object with id, email, name, and role.
 * @returns {Object} 401 - No valid token found or token verification failed.
 */
r.get("/me", (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [AUTH] Get current user request`);

  // Check cookie first, then Authorization header
  let token = req.cookies?.[ENV_COOKIE_NAME];

  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7);
      console.log(`  [OK] Token found in Authorization header`);
    }
  } else {
    console.log(`  [OK] Token found in cookie`);
  }

  if (!token) {
    console.log(`  [FAIL] No token found`);
    return res.status(401).json({ error: "Unauthenticated" });
  }

  try {
    const p = jwt.verify(token, ENV.AUTH_SECRET) as any;
    console.log(`  [OK] Token verified`);
    console.log(`  User ID: ${p.sub}`);
    console.log(`  Email: ${p.email}`);
    console.log(`  Name: ${p.name}`);
    console.log(`  Role: ${p.role}`);

    res.json({
      user: {
        user_id: p.sub,
        email: p.email,
        full_name: p.name,
        role: p.role,
      },
    });
  } catch (error) {
    console.log(`  [FAIL] Token verification failed`);
    console.log(`  Error:`, error instanceof Error ? error.message : error);
    res.status(401).json({ error: "Unauthenticated" });
  }
});

/**
 * POST /api/auth/refresh
 * Refreshes the JWT token to extend the session.
 * Issues a new token with fresh 15-minute expiry.
 *
 * @route POST /refresh
 * @returns {Object} 200 - Success with new token and expiry info.
 * @returns {Object} 401 - Token expired or invalid.
 */
r.post("/refresh", (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [AUTH] Token refresh request`);

  // Check cookie first, then Authorization header
  let token = req.cookies?.[ENV_COOKIE_NAME];

  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    }
  }

  if (!token) {
    console.log(`  [FAIL] No token found`);
    return res.status(401).json({ error: "Unauthenticated" });
  }

  try {
    const p = jwt.verify(token, ENV.AUTH_SECRET) as any;
    console.log(`  [OK] Token verified for user ${p.sub}`);

    // Generate new token with fresh expiry
    const newToken = jwt.sign(
      {
        sub: p.sub,
        email: p.email,
        name: p.name,
        role: p.role,
      },
      ENV.AUTH_SECRET,
      { expiresIn: "15m" }
    );

    res.cookie(ENV_COOKIE_NAME, newToken, {
      httpOnly: true,
      sameSite: ENV.COOKIE_SECURE ? "none" : "lax",
      secure: ENV.COOKIE_SECURE,
      maxAge: 15 * 60 * 1000,
    });

    console.log(`  [OK] Token refreshed for user ${p.sub}`);
    res.json({ ok: true, expiresIn: 15 * 60, token: newToken });
  } catch (error) {
    console.log(`  [FAIL] Token refresh failed - token expired or invalid`);
    console.log(`  Error:`, error instanceof Error ? error.message : error);

    // Clear the expired cookie
    res.clearCookie(ENV_COOKIE_NAME, {
      httpOnly: true,
      sameSite: ENV.COOKIE_SECURE ? "none" : "lax",
      secure: ENV.COOKIE_SECURE,
    });

    res.status(401).json({ error: "Session expired" });
  }
});

export default r;

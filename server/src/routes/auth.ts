import { Router } from "express";
import { pool } from "../db.js";
import jwt from "jsonwebtoken";
import { ENV } from "../env.js";

const r = Router();

const ENV_COOKIE_NAME = ENV.COOKIE_NAME;

r.post("/login", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [AUTH] Login attempt`);

  try {
    const { pin } = req.body ?? {};

    console.log(`  PIN provided: ${pin ? "Yes" : "No"}`);

    if (!pin) {
      console.log(`  [FAIL] Missing required fields`);
      return res.status(400).json({ error: "Missing pin" });
    }

    const pinStr = String(pin).trim();
    const pinIsValid = /^\d{4}$/.test(pinStr);
    if (!pinIsValid) {
      console.log(`  [FAIL] Invalid PIN format: ${pin}`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(`  Querying database for PIN`);
    const q = await pool.query(
      `SELECT id, name, role, active
       FROM employee
       WHERE pin = $1
       LIMIT 1`,
      [pinStr]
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

    console.log(`  [OK] PIN verified`);
    console.log(`  Generating JWT token...`);

    const token = jwt.sign(
      {
        sub: u.id,
        email: `employee${u.id}@example.com`,
        name: u.name,
        role: u.role,
      },
      ENV.AUTH_SECRET,
      { expiresIn: "7d" }
    );

    console.log(`  [OK] Token generated`);
    console.log(`  Setting cookie: ${ENV_COOKIE_NAME}`);
    console.log(`  Cookie secure: ${ENV.COOKIE_SECURE}`);
    console.log(`  Environment: ${process.env.NODE_ENV || "development"}`);

    // Cookie settings for cross-origin requests (Render deployment)
    // sameSite: "none" required for cross-origin, must be secure in production
    res.cookie(ENV_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: ENV.COOKIE_SECURE ? "none" : "lax", // "none" for cross-origin in production
      secure: ENV.COOKIE_SECURE,
      maxAge: 7 * 24 * 60 * 60 * 1000,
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
    });
  } catch (error) {
    console.error(`  [ERROR] Login error:`, error);
    console.error(`  Stack:`, error instanceof Error ? error.stack : "N/A");
    res.status(500).json({ error: "Server error" });
  }
});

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

r.get("/me", (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [AUTH] Get current user request`);

  const token = req.cookies?.[ENV_COOKIE_NAME];

  if (!token) {
    console.log(`  [FAIL] No token found`);
    return res.status(401).json({ error: "Unauthenticated" });
  }

  console.log(`  [OK] Token found`);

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

export default r;

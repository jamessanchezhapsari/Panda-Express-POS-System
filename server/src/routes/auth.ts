import { Router } from "express";
import { pool } from "../db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ENV } from "../env.js";

const r = Router();

const ENV_COOKIE_NAME = ENV.COOKIE_NAME;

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
      `SELECT user_id, employee_id, email, full_name, role, is_active, password_hash
       FROM app_user2
       WHERE employee_id = $1::int
       LIMIT 1`,
      [String(employee_id)]
    );

    console.log(`  Query returned ${q.rows.length} rows`);

    const u = q.rows[0];
    if (!u) {
      console.log(`  User not found`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(`  User found: ${u.full_name} (${u.email})`);
    console.log(`  Role: ${u.role}`);
    console.log(`  Active: ${u.is_active}`);

    if (!u.is_active) {
      console.log(`  [FAIL] User account is not active`);
      return res.status(401).json({ error: "Invalid credentials" });
    }
    console.log(`  Verifying password...`);
    const ok = await bcrypt.compare(String(password), u.password_hash);

    if (!ok) {
      console.log(`  [FAIL] Password verification failed`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(`  [OK] Password verified`);
    console.log(`  Generating JWT token...`);

    const token = jwt.sign(
      { sub: u.user_id, email: u.email, name: u.full_name, role: u.role },
      ENV.AUTH_SECRET,
      { expiresIn: "7d" }
    );

    console.log(`  [OK] Token generated`);
    console.log(`  Setting cookie: ${ENV_COOKIE_NAME}`);
    console.log(`  Cookie secure: ${ENV.COOKIE_SECURE}`);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);

    // Cookie settings for cross-origin requests (Render deployment)
    // sameSite: "none" required for cross-origin, must be secure in production
    res.cookie(ENV_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: ENV.COOKIE_SECURE ? "none" : "lax", // "none" for cross-origin in production
      secure: ENV.COOKIE_SECURE,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    console.log(`  [SUCCESS] Login successful for user: ${u.full_name}`);

    res.json({
      user: {
        user_id: u.user_id,
        employee_id: u.employee_id,
        email: u.email,
        full_name: u.full_name,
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

import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";

const r = Router();
const CUSTOMER_COOKIE = "c_tok";
const AUTH_SECRET = process.env.AUTH_SECRET!;

function setCookie(res: any, payload: object) {
  const token = jwt.sign(payload, AUTH_SECRET, { expiresIn: "30d" });
  res.cookie(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function requireCustomer(req: any, res: any, next: any) {
  const token = req.cookies?.[CUSTOMER_COOKIE];
  if (!token) return res.status(401).json({ error: "unauthorized" });
  try {
    const decoded = jwt.verify(token, AUTH_SECRET) as {
      id: number;
      role: string;
      email?: string;
      full_name?: string;
      points?: number;
    };
    req.customer = decoded;
    next();
  } catch {
    res.status(401).json({ error: "unauthorized" });
  }
}

r.post("/login", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [CUSTOMER] Login attempt`);
  
  const { email, password } = req.body ?? {};
  console.log(`  Email: ${email}`);
  console.log(`  Password provided: ${password ? "Yes" : "No"}`);
  
  if (!email || !password) {
    console.log(`  [FAIL] Missing credentials`);
    return res.status(400).json({ error: "invalid_credentials" });
  }

  const q = `
    select user_id, email, full_name, password_hash, role, is_active, points
    from app_user2
    where email=$1
    limit 1
  `;
  const { rows } = await pool.query(q, [email]);
  console.log(`  Query returned ${rows.length} rows`);
  
  const u = rows[0];
  if (!u) {
    console.log(`  [FAIL] User not found`);
    return res.status(401).json({ error: "invalid_credentials" });
  }

  console.log(`  User found: ${u.full_name}, Role: ${u.role}, Active: ${u.is_active}`);
  
  if (u.role !== "customer") {
    console.log(`  [FAIL] User role is not customer (${u.role})`);
    return res.status(401).json({ error: "invalid_credentials" });
  }
  
  if (!u.is_active) {
    console.log(`  [FAIL] User account is not active`);
    return res.status(401).json({ error: "invalid_credentials" });
  }

  console.log(`  Verifying password...`);
  const ok = await bcrypt.compare(String(password), u.password_hash);
  if (!ok) {
    console.log(`  [FAIL] Password verification failed`);
    return res.status(401).json({ error: "invalid_credentials" });
  }

  console.log(`  [OK] Password verified`);
  setCookie(res, { id: u.user_id, role: "customer", email: u.email, full_name: u.full_name, points: u.points });
  console.log(`  [SUCCESS] Login successful`);
  res.json({ customer: { id: u.user_id, email: u.email, full_name: u.full_name, points: u.points } });
});

r.post("/logout", (_req, res) => {
  res.clearCookie(CUSTOMER_COOKIE, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  res.json({ ok: true });
});

r.get("/me", requireCustomer, (req: any, res) => {
  res.json({ customer: req.customer });
});

export default r;

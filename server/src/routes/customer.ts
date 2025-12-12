/**
 * @fileoverview Customer authentication routes.
 * Handles customer registration, login (email/password and Google OAuth), and session management.
 * @module routes/customer
 */

import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { OAuth2Client } from "google-auth-library";

const r = Router();
/** @constant {string} Cookie name for customer sessions */
const CUSTOMER_COOKIE = "c_tok";
/** @constant {string} Secret for JWT token signing */
const AUTH_SECRET = process.env.AUTH_SECRET!;
/** @type {OAuth2Client} Google OAuth client instance */
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

type QRSessionStatus = "pending" | "claimed" | "expired";
interface QRSession {
  code: string;
  status: QRSessionStatus;
  kioskId?: string | null;
  expiresAt: number;
  customer?: {
    id: number;
    email?: string;
    full_name?: string;
    points?: number;
  };
}

const QR_SESSION_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const qrSessions = new Map<string, QRSession>();

function cleanupExpiredQrSessions() {
  const now = Date.now();
  for (const [code, session] of qrSessions.entries()) {
    // Drop any sessions past their lifetime (including ones we already marked expired).
    if (session.expiresAt <= now || session.status === "expired") {
      qrSessions.delete(code);
    }
  }
}

function generateUniqueCode(): string {
  let code = "";
  do {
    code = Math.random().toString(36).slice(2, 10).toUpperCase();
  } while (qrSessions.has(code));
  return code;
}

function formatDisplayCode(code: string): string {
  const clean = code.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  const short = clean.slice(-6);
  const parts = short.match(/.{1,3}/g);
  return parts ? parts.join("-") : short;
}

/**
 * Sets a JWT cookie for customer authentication.
 * @param {Response} res - Express response object.
 * @param {object} payload - JWT payload data.
 */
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

/**
 * Middleware that requires customer authentication.
 * Verifies JWT token from c_tok cookie and attaches customer to request.
 * @param {Request} req - Express request object.
 * @param {Response} res - Express response object.
 * @param {Function} next - Express next function.
 */
function requireCustomer(req: any, res: any, next: any) {
  let token = req.cookies?.[CUSTOMER_COOKIE];

  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    }
  }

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

/**
 * POST /api/customer/register
 * Registers a new customer account and logs them in.
 *
 * @route POST /register
 * @param {Object} req.body - Registration data.
 * @param {string} req.body.email - Customer email.
 * @param {string} req.body.password - Password (min 8 characters).
 * @param {string} req.body.full_name - Customer's full name.
 * @returns {Object} 201 - Created customer with session cookie.
 * @returns {Object} 400 - Missing fields or password too short.
 * @returns {Object} 409 - Email already exists.
 * @returns {Object} 500 - Registration failed.
 */
r.post("/register", async (req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] [CUSTOMER] Registration attempt`);

  const { email, password, full_name } = req.body ?? {};
  console.log(`  Email: ${email}`);
  console.log(`  Full Name: ${full_name}`);
  console.log(`  Password provided: ${password ? "Yes" : "No"}`);

  // Validate required fields
  if (!email || !password || !full_name) {
    console.log(`  [FAIL] Missing required fields`);
    return res.status(400).json({ error: "missing_fields" });
  }

  // Validate password length
  if (password.length < 8) {
    console.log(`  [FAIL] Password too short`);
    return res.status(400).json({ error: "password_too_short" });
  }

  // Validate email format (basic check)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    console.log(`  [FAIL] Invalid email format`);
    return res.status(400).json({ error: "invalid_email" });
  }

  try {
    // Check if email already exists
    const checkQuery = `
      SELECT user_id FROM app_user2
      WHERE email = $1
      LIMIT 1
    `;
    const checkResult = await pool.query(checkQuery, [email]);

    if (checkResult.rows.length > 0) {
      console.log(`  [FAIL] Email already exists`);
      return res.status(409).json({ error: "email_exists" });
    }

    // Hash password
    console.log(`  Hashing password...`);
    const password_hash = await bcrypt.hash(password, 10);
    console.log(`  Password hashed successfully`);

    // Insert new customer
    const insertQuery = `
      INSERT INTO app_user2 (email, password_hash, full_name, role, is_active, points)
      VALUES ($1, $2, $3, 'customer', true, 0)
      RETURNING user_id, email, full_name, points
    `;
    const insertResult = await pool.query(insertQuery, [
      email,
      password_hash,
      full_name,
    ]);
    const newUser = insertResult.rows[0];

    console.log(`  [SUCCESS] User created with ID: ${newUser.user_id}`);

    // Set cookie and log in the user
    setCookie(res, {
      id: newUser.user_id,
      role: "customer",
      email: newUser.email,
      full_name: newUser.full_name,
      points: newUser.points,
    });

    console.log(`  [SUCCESS] Registration and login successful`);
    res.status(201).json({
      customer: {
        id: newUser.user_id,
        email: newUser.email,
        full_name: newUser.full_name,
        points: newUser.points,
      },
    });
  } catch (error) {
    console.error(`  [ERROR] Database error:`, error);
    res.status(500).json({ error: "registration_failed" });
  }
});
r.post("/redeem", requireCustomer, async (req: any, res) => {
  const cost = 10_000;
  const customerId = req.customer?.id;

  try {
    const { rows } = await pool.query(
      `UPDATE app_user2
       SET points = points - $1
       WHERE user_id = $2 AND points >= $1
       RETURNING points`,
      [cost, customerId]
    );

    if (rows.length === 0) {
      return res.status(400).json({ error: "insufficient_points" });
    }

    res.json({ ok: true, points: rows[0].points });
  } catch (err) {
    console.error("[CUSTOMER] redeem error:", err);
    res.status(500).json({ error: "redeem_failed" });
  }
});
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

  console.log(
    `  User found: ${u.full_name}, Role: ${u.role}, Active: ${u.is_active}`
  );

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
  setCookie(res, {
    id: u.user_id,
    role: "customer",
    email: u.email,
    full_name: u.full_name,
    points: u.points,
  });
  console.log(`  [SUCCESS] Login successful`);
  const token = jwt.sign(
    {
      id: u.user_id,
      role: "customer",
      email: u.email,
      full_name: u.full_name,
      points: u.points,
    },
    AUTH_SECRET,
    { expiresIn: "30d" }
  );

  res.json({
    customer: {
      id: u.user_id,
      email: u.email,
      full_name: u.full_name,
      points: u.points,
    },
    token,
  });
});

/**
 * GET /api/customer/google-client-id
 * Returns the Google OAuth client ID for frontend initialization.
 *
 * @route GET /google-client-id
 * @returns {Object} 200 - { clientId: string }.
 * @returns {Object} 404 - Google client ID not configured.
 */
r.get("/google-client-id", (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return res.status(404).json({ error: "google_client_id_not_configured" });
  }
  res.json({ clientId });
});

/**
 * POST /api/customer/login/google
 * Authenticates a customer using Google OAuth.
 * Creates account if customer doesn't exist.
 *
 * @route POST /login/google
 * @param {Object} req.body - Google credentials.
 * @param {string} req.body.credential - Google ID token.
 * @returns {Object} 200 - Customer data with session cookie.
 * @returns {Object} 400 - Missing credential or no email from Google.
 * @returns {Object} 401 - Invalid Google token.
 */
r.post("/login/google", async (req, res) => {
  const { credential } = req.body;

  if (!credential) return res.status(400).json({ error: "missing_credential" });

  // 1. Verify token with Google
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (e) {
    console.error("Google token error:", e);
    return res.status(401).json({ error: "invalid_google_token" });
  }

  const email = payload?.email;
  const fullName = payload?.name;

  if (!email) return res.status(400).json({ error: "no_email_from_google" });

  // 2. Lookup user in DB
  const q = `
    SELECT user_id, full_name, role, is_active, points
    FROM app_user2
    WHERE email=$1
    LIMIT 1
  `;
  const { rows } = await pool.query(q, [email]);
  let user = rows[0];

  // 3. If not found → create user
  if (!user) {
    const insert = `
      INSERT INTO app_user2 (email, password_hash, full_name, role, is_active)
      VALUES ($1, 'GooglePassword', $2, 'customer', true)
      RETURNING user_id, password_hash, full_name, role, is_active, points;
    `;
    const result = await pool.query(insert, [email, fullName]);
    user = result.rows[0];
  }

  // 4. Log user in (same as password method)
  setCookie(res, {
    id: user.user_id,
    role: "customer",
    email,
    full_name: user.full_name,
    points: user.points,
  });

  const token = jwt.sign(
    {
      id: user.user_id,
      role: "customer",
      email,
      full_name: user.full_name,
      points: user.points,
    },
    AUTH_SECRET,
    { expiresIn: "30d" }
  );

  res.json({
    customer: {
      id: user.user_id,
      email,
      full_name: user.full_name,
      points: user.points,
    },
    token,
  });
});

/**
 * POST /api/customer/logout
 * Logs out the current customer by clearing the session cookie.
 *
 * @route POST /logout
 * @returns {Object} 200 - { ok: true }.
 */
r.post("/logout", (_req, res) => {
  res.clearCookie(CUSTOMER_COOKIE, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  res.json({ ok: true });
});

/**
 * GET /api/customer/me
 * Returns the currently authenticated customer's information.
 *
 * @route GET /me
 * @returns {Object} 200 - { customer: CustomerData }.
 * @returns {Object} 401 - Not authenticated.
 */
r.get("/me", requireCustomer, (req: any, res) => {
  res.json({ customer: req.customer });
});

/**
 * POST /api/customer/qr-login/session
 * Creates a short-lived QR login session for kiosk sign-in.
 */
r.post("/qr-login/session", (req, res) => {
  cleanupExpiredQrSessions();

  const kioskId = req.body?.kioskId ?? null;
  const code = generateUniqueCode();
  const expiresAt = Date.now() + QR_SESSION_DURATION_MS;

  qrSessions.set(code, {
    code,
    status: "pending",
    kioskId,
    expiresAt,
  });

  res.json({
    code,
    displayCode: formatDisplayCode(code),
    expiresAt: new Date(expiresAt).toISOString(),
  });
});

/**
 * GET /api/customer/qr-login/session/:code/status
 * Returns current status of a QR login session. Sets customer cookie when claimed.
 */
r.get("/qr-login/session/:code/status", (req, res) => {
  const rawCode = String(req.params.code || "").trim().toUpperCase();
  cleanupExpiredQrSessions();

  const session = qrSessions.get(rawCode);
  if (!session) {
    return res.status(404).json({ status: "expired" });
  }

  if (session.status === "expired") {
    return res.json({ status: "expired" });
  }

  if (session.status === "claimed" && session.customer) {
    setCookie(res, {
      id: session.customer.id,
      role: "customer",
      email: session.customer.email,
      full_name: session.customer.full_name,
      points: session.customer.points,
    });
    qrSessions.delete(rawCode);
    return res.json({
      status: "claimed",
      customer: session.customer,
    });
  }

  return res.json({
    status: session.status,
    expiresAt: new Date(session.expiresAt).toISOString(),
    code: session.code,
    displayCode: formatDisplayCode(session.code),
  });
});

/**
 * POST /api/customer/qr-login/claim
 * Claims a QR login session for the authenticated customer.
 */
r.post("/qr-login/claim", requireCustomer, (req: any, res) => {
  const rawCode = String(req.body?.code || "").trim().toUpperCase();
  if (!rawCode) {
    return res.status(400).json({ error: "missing_code" });
  }

  cleanupExpiredQrSessions();
  const session = qrSessions.get(rawCode);
  if (!session) {
    return res.status(404).json({ error: "session_not_found" });
  }

  if (session.expiresAt <= Date.now()) {
    qrSessions.set(rawCode, { ...session, status: "expired" });
    return res.status(400).json({ error: "session_expired" });
  }

  qrSessions.set(rawCode, {
    ...session,
    status: "claimed",
    customer: req.customer,
  });

  res.json({ ok: true });
});

export default r;

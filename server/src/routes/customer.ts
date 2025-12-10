import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { OAuth2Client } from "google-auth-library";
import { randomUUID } from "crypto";

const r = Router();
const CUSTOMER_COOKIE = "c_tok";
const AUTH_SECRET = process.env.AUTH_SECRET!;
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const QR_SESSION_DURATION_MS = 2 * 60 * 1000; // 2 minutes

const toDisplayCode = (code: string) =>
  code?.replace(/-/g, "").toUpperCase().slice(-6) ?? "";

async function generateUniqueCode() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = randomUUID();
    const { rowCount } = await pool.query(
      `SELECT 1 FROM qr_login_session WHERE public_code = $1 LIMIT 1`,
      [candidate]
    );
    if (rowCount === 0) {
      return candidate;
    }
  }
  throw new Error("unable_to_generate_qr_code");
}

async function cleanupExpiredQrSessions() {
  await pool.query(
    `DELETE FROM qr_login_session WHERE expires_at < NOW() - INTERVAL '10 minutes'`
  );
}

function setCookie(res: any, payload: object) {
  const token = jwt.sign(payload, AUTH_SECRET, { expiresIn: "30d" });
  res.cookie(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  return token;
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

r.post("/qr-login/session", async (req, res) => {
  try {
    await cleanupExpiredQrSessions();
    const kioskId = req.body?.kioskId ?? null;
    const code = await generateUniqueCode();
    const expiresAt = new Date(Date.now() + QR_SESSION_DURATION_MS);

    const { rows } = await pool.query(
      `
        INSERT INTO qr_login_session (public_code, kiosk_id, status, expires_at)
        VALUES ($1, $2, 'pending', $3)
        RETURNING id, public_code, expires_at
      `,
      [code, kioskId, expiresAt]
    );

    const session = rows[0];
    res.json({
      sessionId: session.id,
      code: session.public_code,
      displayCode: toDisplayCode(session.public_code),
      expiresAt: session.expires_at,
    });
  } catch (error) {
    console.error("[QR LOGIN] Failed to create session:", error);
    res.status(500).json({ error: "failed_to_create_qr_session" });
  }
});

r.get("/qr-login/session/:code/status", async (req, res) => {
  const normalizedCode = String(req.params.code || "").trim();
  if (!normalizedCode) {
    return res.status(400).json({ error: "missing_code" });
  }

  try {
    const { rows } = await pool.query(
      `
        SELECT id, public_code, customer_id, status, expires_at
        FROM qr_login_session
        WHERE public_code = $1
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [normalizedCode]
    );
    const session = rows[0];
    if (!session) {
      return res.status(404).json({ status: "expired" });
    }

    const expiresAt = session.expires_at ? new Date(session.expires_at) : null;
    const now = new Date();
    const isExpired =
      !!expiresAt && expiresAt.getTime() <= now.getTime() && session.status !== "claimed";

    if (isExpired) {
      if (session.status !== "expired") {
        await pool.query(
          `UPDATE qr_login_session SET status = 'expired' WHERE id = $1`,
          [session.id]
        );
      }
      return res.json({ status: "expired" });
    }

    if (session.status === "claimed" && session.customer_id) {
      const { rows: customerRows } = await pool.query(
        `
          SELECT user_id, email, full_name, points
          FROM app_user2
          WHERE user_id = $1
          LIMIT 1
        `,
        [session.customer_id]
      );

      const customerData = customerRows[0];
      if (!customerData) {
        return res.json({ status: "expired" });
      }

      setCookie(res, {
        id: customerData.user_id,
        role: "customer",
        email: customerData.email,
        full_name: customerData.full_name,
        points: customerData.points,
      });

      return res.json({
        status: "claimed",
        customer: {
          id: customerData.user_id,
          email: customerData.email,
          full_name: customerData.full_name,
          points: customerData.points,
        },
      });
    }

    const responsePayload: any = {
      status: session.status ?? "pending",
      expiresAt: session.expires_at,
      code: session.public_code,
      displayCode: toDisplayCode(session.public_code),
    };

    return res.json(responsePayload);
  } catch (error) {
    console.error("[QR LOGIN] Failed to fetch session status:", error);
    res.status(500).json({ error: "failed_to_check_status" });
  }
});

r.post("/qr-login/claim", requireCustomer, async (req: any, res) => {
  const rawCode = String(req.body?.code || "").trim();
  if (!rawCode) {
    return res.status(400).json({ error: "missing_code" });
  }

  try {
    const { rows } = await pool.query(
      `
        SELECT id, status, expires_at, customer_id
        FROM qr_login_session
        WHERE public_code = $1
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [rawCode]
    );
    const session = rows[0];
    if (!session) {
      return res.status(404).json({ error: "session_not_found" });
    }

    const expiresAt = session.expires_at ? new Date(session.expires_at) : null;
    const now = new Date();
    const isExpired = !!expiresAt && expiresAt.getTime() <= now.getTime();
    if (isExpired) {
      if (session.status !== "expired") {
        await pool.query(
          `UPDATE qr_login_session SET status = 'expired' WHERE id = $1`,
          [session.id]
        );
      }
      return res.status(410).json({ error: "session_expired" });
    }

    if (session.status === "claimed") {
      if (session.customer_id === req.customer?.id) {
        return res.json({ ok: true });
      }
      return res.status(409).json({ error: "session_claimed" });
    }

    await pool.query(
      `
        UPDATE qr_login_session
        SET status = 'claimed', customer_id = $1, claimed_at = NOW()
        WHERE id = $2
      `,
      [req.customer.id, session.id]
    );

    res.json({ ok: true });
  } catch (error) {
    console.error("[QR LOGIN] Failed to claim session:", error);
    res.status(500).json({ error: "failed_to_claim_session" });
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
  const token = setCookie(res, { id: u.user_id, role: "customer", email: u.email, full_name: u.full_name, points: u.points });
  console.log(`  [SUCCESS] Login successful`);
  res.json({ token, customer: { id: u.user_id, email: u.email, full_name: u.full_name, points: u.points } });
});

// Expose Google OAuth client ID so frontend can initialize Sign-In even without build-time env
r.get("/google-client-id", (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return res
      .status(404)
      .json({ error: "google_client_id_not_configured" });
  }
  res.json({ clientId });
});

//// Google Authentication
r.post("/login/google", async (req, res) => {
  const { credential } = req.body;

  if (!credential)
    return res.status(400).json({ error: "missing_credential" });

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

  if (!email)
    return res.status(400).json({ error: "no_email_from_google" });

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
  const token = setCookie(res, {
    id: user.user_id,
    role: "customer",
    email,
    full_name: user.full_name,
    points: user.points,
  });

  res.json({ token, customer: {
    id: user.user_id,
    email,
    full_name: user.full_name,
    points: user.points
  }});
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

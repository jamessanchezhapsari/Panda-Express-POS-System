import { Router } from "express";
import { pool } from "../db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ENV } from "../env";

const r = Router();

const ENV_COOKIE_NAME = ENV.COOKIE_NAME;

r.post("/login", async (req, res) => {
  try {
    const { employee_id, password } = req.body ?? {};
    if (!employee_id || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const q = await pool.query(
      `SELECT user_id, employee_id, email, full_name, role, is_active, password_hash
       FROM app_user2
       WHERE employee_id = $1::int
       LIMIT 1`,
      [String(employee_id)]
    );

    const u = q.rows[0];
    if (!u || !u.is_active) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(String(password), u.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { sub: u.user_id, email: u.email, name: u.full_name, role: u.role },
      ENV.AUTH_SECRET,
      { expiresIn: "7d" }
    );

    // Cookie will be sent with every request to server
    res.cookie(ENV_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: ENV.COOKIE_SECURE,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      user: {
        user_id: u.user_id,
        employee_id: u.employee_id,
        email: u.email,
        full_name: u.full_name,   
        role: u.role,
      },
    });
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

export default r;

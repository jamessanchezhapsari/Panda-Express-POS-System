import express from "express";
import pool from "../db.js";

const router = express.Router();

interface ComboType {
  id: number;
  name: string;
  num_entrees: number;
  num_sides: number;
  base_price: number;
}

// Get all combo types
router.get("/", async (req, res) => {
  try {
    const result = await pool.query<ComboType>(
      "SELECT * FROM combo_type ORDER BY id"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching combo types:", err);
    res.status(500).json({ error: "Failed to fetch combo types" });
  }
});

export default router;

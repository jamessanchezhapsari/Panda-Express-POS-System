import express from 'express';
import pool from '../db';
import { Order } from "../types";
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Create a new order
router.post('/', requireAuth(), async (req, res) => {
    try {
        const { employeeId, orderType, totalPrice, orderStatus } = req.body;

        if (!orderType || !totalPrice || !orderStatus) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const result = await pool.query<Order>(
            `INSERT INTO "order" (employee_id, order_type, total_price, order_status, order_timestamp)
             VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP(0))
             RETURNING *`,
            [employeeId, orderType, totalPrice, orderStatus]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Error creating order:", error);
        res.status(500).json({ error: "Failed to create order" });
    }
});

// Get order by ID
router.get('/:id', requireAuth(), async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query<Order>(
            `SELECT * FROM "order" WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Order not found" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Error fetching order:", error);
        res.status(500).json({ error: "Failed to fetch order" });
    }
});

// Get X most recent orders
router.get('/recent/:limit', requireAuth(), async (req, res) => {
    try {
        const limit = parseInt(req.params.limit);

        const result = await pool.query<Order>(
            `SELECT * FROM "order"
             ORDER BY order_timestamp DESC
             LIMIT $1`,
            [limit]
        );

        res.json(result.rows);
    } catch (error) {
        console.error("Error fetching recent orders:", error);
        res.status(500).json({ error: "Failed to fetch recent orders" });
    }
});

export default router;
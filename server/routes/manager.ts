import express from 'express';
import pool from '../db';
import { XReport, Inventory, RestockHistory, Employee } from "../types";

const router = express.Router();


// Get X-Report
router.get('/xreport/', async (req, res) => {
    try {
        const result = await pool.query<XReport>( 
            `  SELECT
                    EXTRACT(HOUR FROM order_timestamp) AS hour, 
                    COUNT(*) AS orders, 
                    COALESCE(SUM(total_price), 0) AS revenue 
                FROM "order" 
                WHERE DATE(order_timestamp) = CURRENT_DATE 
                  AND order_timestamp <= CURRENT_TIMESTAMP 
                GROUP BY EXTRACT(HOUR FROM order_timestamp) 
                ORDER BY hour; `);
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching x-report:', err);
        res.status(500).json({ error: 'Failed to fetch x-report' });
    }
});


// List inventory
router.get('/inventory/', async (req, res) => {
    try {
        const result = await pool.query<Inventory>( 
              "SELECT id, name, quantity, unit, reorder_threshold, availability FROM inventory ORDER BY id;");
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching inventory:', err);
        res.status(500).json({ error: 'Failed to fetch inventory' });
    }
});

// List Restock History
router.get('/restockhistory/', async (req, res) => {
    try {
        const result = await pool.query<RestockHistory>( 
             `
                SELECT ir.inventory_id, i.name, ir.quantity, i.unit, ir.restock_timestamp
                FROM inventory_restock ir
                JOIN inventory i ON i.id = ir.inventory_id
                ORDER BY ir.restock_timestamp DESC;
            `);
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching menu items:', err);
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
});

// Get Restock Report
router.get('/restockreport/', async (req, res) => {
    try {
        const result = await pool.query<RestockHistory>( 
             `
                SELECT id, name, quantity, unit, reorder_threshold
                FROM inventory
                WHERE quantity <= reorder_threshold
                ORDER BY quantity ASC
            `);
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching menu items:', err);
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
});

// List Employees
router.get('/employees/', async (req, res) => {
    try {
        const result = await pool.query<Employee>( 
             `
                SELECT e.id, e.name, e.role FROM employee e
                    WHERE e.active = TRUE
                    ORDER BY e.id;
            `);
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching employee list:', err);
        res.status(500).json({ error: 'Failed to fetch employee list' });
    }
});
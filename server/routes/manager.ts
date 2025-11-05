import express from 'express';
import pool from '../db';
import { XReport, Inventory, RestockHistory, Employee, SalesByDay, SalesByItem } from "../types";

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


// Get sales by day
router.get('/sales/day/:startDate/:endDate/', async (req, res) => {
    try {
        const result = await pool.query<SalesByDay>( 
             `
                SELECT DATE(order_timestamp) AS day, SUM(total_price) AS revenue, COUNT(*) AS orders
                    FROM "order"
                    WHERE order_timestamp >= $1::date
                    AND order_timestamp < ($2::date + INTERVAL '1 day')
                    GROUP BY DATE(order_timestamp)
                    ORDER BY day
            `, [req.params.startDate, req.params.endDate]);
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching sales by day:', err);
        res.status(500).json({ error: 'Failed to fetch sales by day' });
    }
});



// Get sales by item
router.get('/sales/item/:startTime/:endTime/', async (req, res) => {
    try {
        const result = await pool.query<SalesByItem>( 
             `
                SELECT
                mi.id        AS item_id,
                mi.name      AS item_name,
                mi.category  AS category,
                COUNT(*)     AS qty_sold
                FROM payment       p
                JOIN order_combo   oc  ON oc.order_id  = p.order_id
                JOIN combo_item    ci  ON ci.combo_id  = oc.id
                JOIN menu_item     mi  ON mi.id        = ci.menu_item_id
                WHERE p.timestamp >= $1::timestamp
                AND p.timestamp <  ($2::timestamp)
                GROUP BY mi.id, mi.name, mi.category
                ORDER BY qty_sold DESC, item_name ASC
            `, [req.params.startTime, req.params.endTime]);
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching sales by item:', err);
        res.status(500).json({ error: 'Failed to fetch sales by item' });
    }
});



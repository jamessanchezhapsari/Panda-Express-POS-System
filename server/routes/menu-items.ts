import express from 'express';
import pool from '../db';
import { MenuItem } from "../types";
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Get all menu items
router.get('/', requireAuth(), async (req, res) => {
    try {
        const result = await pool.query<MenuItem>(
            'SELECT * FROM menu_item'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching menu items:', err);
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
});

// Get menu item by ID
router.get('/:id', requireAuth(), async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query<MenuItem>(
            'SELECT * FROM menu_item WHERE id = $1', [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Menu item not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error fetching menu item:', err);
        res.status(500).json({ error: 'Failed to fetch menu item' });
    }
});

////// MANAGER/ADMIN FUNCTIONS

// Add item
router.post('/', requireAuth(["manager", "admin"]), async (req, res) => {
    try {
        const { name, category, price, availability } = req.body;

        const result = await pool.query<MenuItem>(
            `INSERT INTO menu_item (name, category, price, availability)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [name, category, price, availability ?? true]
        );

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error adding menu item:', err);
        res.status(500).json({ error: 'Failed to add menu item' });
    }
});

// Update price,  (notice PATCH bc we're updating)
router.patch('/:id/price', requireAuth(["manager", "admin"]), async (req, res) => {
    try {
        const { id } = req.params;
        const { price } = req.body;

        const result = await pool.query<MenuItem>(
            `UPDATE menu_item SET price = $1 WHERE id = $2 RETURNING *`,
            [price, id]
        );

        if (!result.rows.length) return res.status(404).json({ error: "Item not found" });

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error updating price:', err);
        res.status(500).json({ error: 'Failed to update price' });
    }
});

// Delete item
router.delete('/:id', requireAuth(["manager", "admin"]), async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM menu_item WHERE id = $1 RETURNING *`,
            [id]
        );

        if (!result.rows.length) return res.status(404).json({ error: "Item not found" });

        res.json({ success: true, deleted: result.rows[0] });
    } catch (err) {
        console.error('Error deleting item:', err);
        res.status(500).json({ error: 'Failed to delete item' });
    }
});

// Edit ingredients

export default router;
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

export default router;
import express from 'express';
import pool from '../db';
import { InventoryItem } from "../types";
import { requireAuth } from '../middleware/auth';

const router = express.Router();

// Get all menu items
router.get('/', requireAuth(["manager","admin"]), async (req, res) => {
    try {
        const result = await pool.query<InventoryItem>(
            'SELECT * FROM inventory'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching inventory items:', err);
        res.status(500).json({ error: 'Failed to fetch inventory items' });
    }
});

// Get menu item by ID
router.get('/:id', requireAuth(["manager","admin"]), async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query<InventoryItem>(
            'SELECT * FROM inventory WHERE id = $1', [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Inventory item not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error fetching inventory item:', err);
        res.status(500).json({ error: 'Failed to fetch inventory item' });
    }
});

// add item
router.post('/', requireAuth(["manager","admin"]), async (req, res) => {
    const { name, quantity, category, unit, reorder_threshold, availability } = req.body;

    if (!name || quantity === undefined || !category || !unit || reorder_threshold === undefined) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    try {
        const result = await pool.query(
            `INSERT INTO inventory (name, quantity, category, unit, reorder_threshold, availability)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [name, quantity, category, unit, reorder_threshold, availability ?? true]
        );

        res.status(201).json(result.rows[0] as InventoryItem);
    } catch (err) {
        console.error("Error inserting inventory:", err);
        res.status(500).json({ error: "Failed to add inventory item" });
    }
});

// update quantity
router.patch('/:id/quantity', requireAuth(["manager","admin"]), async (req, res) => {
    const id = req.params.id;
    const { quantity } = req.body;

    if (quantity === undefined) {
        return res.status(400).json({ error: "Quantity is required" });
    }

    try {
        const result = await pool.query(
            `UPDATE inventory SET quantity = $1 WHERE id = $2 RETURNING *`,
            [quantity, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Inventory item not found" });
        }

        res.json(result.rows[0] as InventoryItem);
    } catch (err) {
        console.error("Error updating quantity:", err);
        res.status(500).json({ error: "Failed to update quantity" });
    }
});

// delete item
router.delete('/:id', requireAuth(["manager","admin"]), async (req, res) => {
    const id = req.params.id;

    try {
        const result = await pool.query(
            `DELETE FROM inventory WHERE id = $1 RETURNING *`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Inventory item not found" });
        }

        res.json({ success: true });
    } catch (err) {
        console.error("Error deleting inventory item:", err);
        res.status(500).json({ error: "Failed to delete inventory item" });
    }
});

export default router;
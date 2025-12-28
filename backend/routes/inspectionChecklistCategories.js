const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// --- Inspection Checklist Category Management Routes (Admin Only) ---
router.get('/', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM inspection_checklist_categories ORDER BY created_at DESC');
        res.setHeader('Cache-Control', 'no-cache');
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.post('/', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { name, checklist_items } = req.body;
        if (!name || !checklist_items) {
            return res.status(400).json({ message: 'Name and checklist items are required.' });
        }
        const result = await db.query(
            'INSERT INTO inspection_checklist_categories (name, checklist_items) VALUES ($1, $2) RETURNING *',
            [name, JSON.stringify(checklist_items)]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        if (err.code === '23505') { // unique_violation for the name
            return res.status(409).json({ message: 'An inspection checklist category with this name already exists.' });
        }
        res.status(500).json({ message: 'Server Error' });
    }
});

router.put('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, checklist_items } = req.body;
        if (!name || !checklist_items) {
            return res.status(400).json({ message: 'Name and checklist items are required.' });
        }
        const result = await db.query(
            'UPDATE inspection_checklist_categories SET name = $1, checklist_items = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
            [name, JSON.stringify(checklist_items), id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Inspection checklist category not found.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        if (err.code === '23505') {
            return res.status(409).json({ message: 'An inspection checklist category with this name already exists.' });
        }
        res.status(500).json({ message: 'Server Error' });
    }
});

router.delete('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM inspection_checklist_categories WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Inspection checklist category not found.' });
        }
        res.status(204).send();
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

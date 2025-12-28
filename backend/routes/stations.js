const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// --- Station Management Routes ---
router.get('/', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM stations ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('SELECT * FROM stations WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Station not found.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.post('/', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { name, province, city, road_name, longitude, latitude, ownership_type } = req.body;
        if (!name) {
            return res.status(400).json({ message: 'Station name is required.' });
        }
        const result = await db.query(
            'INSERT INTO stations (name, province, city, road_name, longitude, latitude, ownership_type) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
            [name, province, city, road_name, longitude, latitude, ownership_type]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.put('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, province, city, road_name, longitude, latitude, ownership_type } = req.body;
        if (!name) {
            return res.status(400).json({ message: 'Station name is required.' });
        }
        const result = await db.query(
            'UPDATE stations SET name = $1, province = $2, city = $3, road_name = $4, longitude = $5, latitude = $6, ownership_type = $7 WHERE id = $8 RETURNING *',
            [name, province, city, road_name, longitude, latitude, ownership_type, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Station not found.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.delete('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM stations WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Station not found.' });
        }
        res.status(204).send();
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

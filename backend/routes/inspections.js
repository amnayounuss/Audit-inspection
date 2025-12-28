const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// --- Secured API Routes for Inspections ---
router.get('/', authenticateToken, async (req, res) => {
    if (req.user.role === 'auditor') {
        return res.status(403).json({ message: 'Access denied: Auditors should use the /api/audits endpoint.' });
    }
    try {
        let result;
        if (req.user.role === 'admin' || req.user.role === 'manager') {
            result = await db.query('SELECT i.id, i.type, i.inspection_date, s.name as station_name FROM inspections i LEFT JOIN stations s ON i.station_id = s.id ORDER BY i.timestamp DESC');
        } else {
            result = await db.query('SELECT id, type, inspection_date FROM inspections WHERE station_id = $1 ORDER BY timestamp DESC', [req.user.station_id]);
        }
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.get('/:id', authenticateToken, async (req, res) => {
    if (req.user.role === 'auditor') {
        return res.status(403).json({ message: 'Access denied: Auditors should use the /api/audits endpoint.' });
    }
    try {
        const { id } = req.params;
        let result;
        if (req.user.role === 'admin' || req.user.role === 'manager') {
            result = await db.query('SELECT * FROM inspections WHERE id = $1', [id]);
        } else {
            result = await db.query('SELECT * FROM inspections WHERE id = $1 AND station_id = $2', [id, req.user.station_id]);
        }
        if (result.rows.length === 0) return res.status(404).json({ message: 'Inspection not found or access denied.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    if (req.user.role === 'auditor') {
        return res.status(403).json({ message: 'Access denied: Auditors should use the /api/audits endpoint.' });
    }
    try {
        const { type, inspectionDate, notes, checks } = req.body;
        const { id: user_id, station_id: user_station_id } = req.user; // Renamed to avoid conflict
        let inspectionStationId = req.body.station_id; // Get station_id from body

        if (req.user.role === 'supervisor') {
            if (!user_station_id) {
                return res.status(400).json({ message: `Supervisor must be assigned to a station to create an inspection.` });
            }
            // Supervisors can only create inspections for their own station
            inspectionStationId = user_station_id;
        }

        const result = await db.query(
            'INSERT INTO inspections (type, inspection_date, notes, checks, user_id, station_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [type, inspectionDate, notes, checks, user_id, inspectionStationId]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.put('/:id', authenticateToken, async (req, res) => {
    if (req.user.role === 'auditor') {
        return res.status(403).json({ message: 'Access denied: Auditors do not manage inspections.' });
    }
    try {
        const { id } = req.params;
        const { type, inspectionDate, notes, checks } = req.body;
        let query;
        let queryParams;
        if (req.user.role === 'admin' || req.user.role === 'manager') {
            query = 'UPDATE inspections SET type = $1, inspection_date = $2, notes = $3, checks = $4 WHERE id = $5 RETURNING *';
            queryParams = [type, inspectionDate, notes, checks, id];
        } else if (req.user.role === 'supervisor') {
             // Supervisor can only update inspections in their assigned station
             query = 'UPDATE inspections SET type = $1, inspection_date = $2, notes = $3, checks = $4 WHERE id = $5 AND station_id = $6 RETURNING *';
             queryParams = [type, inspectionDate, notes, checks, id, req.user.station_id];
        } else {
             // Other roles (if any) or default behavior for non-admin/non-auditor/non-supervisor
             query = 'UPDATE inspections SET type = $1, inspection_date = $2, notes = $3, checks = $4 WHERE id = $5 AND user_id = $6 RETURNING *';
             queryParams = [type, inspectionDate, notes, checks, id, req.user.id];
        }
        const result = await db.query(query, queryParams);
        if (result.rows.length === 0) return res.status(404).json({ message: 'Inspection not found or access denied' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.delete('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM inspections WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) return res.status(404).json({ message: 'Inspection not found' });
        res.status(204).send();
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

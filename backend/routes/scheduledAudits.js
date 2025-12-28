const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, isAdmin, canAccessScheduledAudits } = require('../middleware/auth');

// --- Scheduled Audit Routes ---
router.post('/', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { audit_date, station_id, assigned_to_id, audit_category_id } = req.body;
        const created_by_id = req.user.id;

        if (!audit_date || !station_id || !assigned_to_id || !audit_category_id) {
            return res.status(400).json({ message: 'Date, station, assignee, and category are required.' });
        }

        const result = await db.query(
            'INSERT INTO scheduled_audits (audit_date, station_id, assigned_to_id, audit_category_id, created_by_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [audit_date, station_id, assigned_to_id, audit_category_id, created_by_id]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.get('/', authenticateToken, canAccessScheduledAudits, async (req, res) => {
    try {
        const result = await db.query(`
            SELECT sa.*, s.name as station_name, u.email as assigned_to_email, ac.name as category_name
            FROM scheduled_audits sa
            JOIN stations s ON sa.station_id = s.id
            JOIN users u ON sa.assigned_to_id = u.id
            JOIN audit_categories ac ON sa.audit_category_id = ac.id
            ORDER BY sa.audit_date DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.put('/:id/status', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const validStatuses = ['scheduled', 'report_submitted', 'closed'];

        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status provided.' });
        }
        
        // Authorization: Admin can change status, auditor can only change to 'report_submitted'
        if (req.user.role === 'auditor' && status !== 'report_submitted') {
            return res.status(403).json({ message: 'Auditors can only mark audits as report_submitted.' });
        }

        const result = await db.query(
            'UPDATE scheduled_audits SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Scheduled audit not found.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const userStationId = req.user.station_id;
        
        let query;
        let queryParams = [userId];
        
        if (userRole === 'auditor') {
            query = `
                SELECT sa.*, s.name as station_name, u.email as assigned_to_email, ac.name as category_name
                FROM scheduled_audits sa
                JOIN stations s ON sa.station_id = s.id
                JOIN users u ON sa.assigned_to_id = u.id
                JOIN audit_categories ac ON sa.audit_category_id = ac.id
                WHERE sa.assigned_to_id = $1
                ORDER BY sa.audit_date DESC
            `;
        } else if (userRole === 'supervisor') {
             query = `
                SELECT sa.*, s.name as station_name, u.email as assigned_to_email, ac.name as category_name
                FROM scheduled_audits sa
                JOIN stations s ON sa.station_id = s.id
                JOIN users u ON sa.assigned_to_id = u.id
                JOIN audit_categories ac ON sa.audit_category_id = ac.id
                WHERE sa.station_id = $1
                ORDER BY sa.audit_date DESC
            `;
            queryParams = [userStationId];
        } else {
            return res.json([]);
        }

        const result = await db.query(query, queryParams);
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../uploads');
// Ensure uploads directory exists
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// --- Multer Configuration for File Uploads ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    },
});

const upload = multer({ storage: storage });

// GET all incidents (admin: all, others: their station's)
router.get('/', authenticateToken, async (req, res) => {
    try {
        let query = `
            SELECT 
                i.id, i.title, i.status, i.priority, i.reported_at, i.station_id,
                u.email AS reporter_email, s.name AS station_name, i.attachments
            FROM incidents i
            JOIN users u ON i.reported_by_user_id = u.id
            LEFT JOIN stations s ON i.station_id = s.id
            ORDER BY i.reported_at DESC
        `;
        let params = [];

        if (req.user.role === 'admin' || req.user.role === 'manager' || (req.user.role === 'auditor' && !req.user.station_id)) {
            // Admin and Auditors without a specific station_id see all incidents
            // No changes to query or params
        } else {
            // Supervisors and Auditors with a station_id only see incidents for their station
            if (!req.user.station_id) {
                return res.status(403).json({ message: 'Access denied: User not assigned to a station.' });
            }
            query = `
                SELECT 
                    i.id, i.title, i.status, i.priority, i.reported_at, i.station_id,
                    u.email AS reporter_email, s.name AS station_name, i.attachments
                FROM incidents i
                JOIN users u ON i.reported_by_user_id = u.id
                LEFT JOIN stations s ON i.station_id = s.id
                WHERE i.station_id = $1
                ORDER BY i.reported_at DESC
            `;
            params.push(req.user.station_id);
        }

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// GET a single incident
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        let query = `
            SELECT 
                i.id, i.title, i.description, i.status, i.priority, i.reported_at, i.resolved_at,
                i.station_id, i.reported_by_user_id, i.attachments,
                u.email AS reporter_email, s.name AS station_name
            FROM incidents i
            JOIN users u ON i.reported_by_user_id = u.id
            LEFT JOIN stations s ON i.station_id = s.id
            WHERE i.id = $1
        `;
        let params = [id];

        if (req.user.role !== 'admin' && req.user.role !== 'manager' && req.user.role !== 'auditor') {
            if (!req.user.station_id) {
                return res.status(403).json({ message: 'Access denied: User not assigned to a station.' });
            }
            query += ' AND i.station_id = $2';
            params.push(req.user.station_id);
        }

        const result = await db.query(query, params);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Incident not found or access denied.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});


// POST a new incident
router.post('/', authenticateToken, upload.array('attachments', 5), async (req, res) => {
    try {
        const { title, description, priority, station_id } = req.body;
        const reported_by_user_id = req.user.id;
        
        if (!title || !priority) {
            return res.status(400).json({ message: 'Title and priority are required.' });
        }

        // Handle attachments
        const attachments = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

        // Determine station_id for the incident
        let incidentStationId = station_id; // Default to provided station_id
        if (req.user.role === 'supervisor') {
            // Supervisors can only report incidents for their assigned station
            if (!req.user.station_id || (station_id && req.user.station_id !== station_id)) {
                return res.status(403).json({ message: 'Supervisor can only report incidents for their assigned station.' });
            }
            incidentStationId = req.user.station_id;
        }

        const result = await db.query(
            'INSERT INTO incidents (title, description, priority, reported_by_user_id, station_id, attachments) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [title, description, priority, reported_by_user_id, incidentStationId, JSON.stringify(attachments)]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        // Clean up uploaded files if DB insertion fails
        if (req.files) {
            req.files.forEach(file => fs.unlinkSync(file.path));
        }
        res.status(500).json({ message: 'Server Error' });
    }
});


// PUT update an incident
router.put('/:id', authenticateToken, upload.array('attachments', 5), async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, status, priority, station_id, resolved_at, existing_attachments } = req.body;
        
        let existingAttachmentsParsed = [];
        if (existing_attachments && typeof existing_attachments === 'string') {
            try {
                existingAttachmentsParsed = JSON.parse(existing_attachments);
            } catch (e) {
                console.warn("Could not parse existing_attachments:", existing_attachments);
            }
        } else if (Array.isArray(existing_attachments)) {
            existingAttachmentsParsed = existing_attachments;
        }

        // Add newly uploaded files to existing attachments
        const newAttachments = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];
        const allAttachments = [...existingAttachmentsParsed, ...newAttachments];

        // Retrieve current incident to check permissions
        const currentIncidentResult = await db.query('SELECT reported_by_user_id, station_id FROM incidents WHERE id = $1', [id]);
        if (currentIncidentResult.rows.length === 0) {
            // Clean up new uploads if incident not found
            if (req.files) { req.files.forEach(file => fs.unlinkSync(file.path)); }
            return res.status(404).json({ message: 'Incident not found.' });
        }
        const currentIncident = currentIncidentResult.rows[0];

        // Authorization check: Admin/Auditor can update any. Reporter can update their own. Supervisor can update their station's.
        if (req.user.role !== 'admin' && req.user.role !== 'manager' && req.user.role !== 'auditor' &&
            req.user.id !== currentIncident.reported_by_user_id &&
            (req.user.role === 'supervisor' && req.user.station_id !== currentIncident.station_id)) {
            // Clean up new uploads if not authorized
            if (req.files) { req.files.forEach(file => fs.unlinkSync(file.path)); }
            return res.status(403).json({ message: 'Access denied: You can only update your own incidents or incidents from your assigned station.' });
        }
        
        // Ensure supervisors only update incidents for their station
        let incidentStationId = station_id;
        if (req.user.role === 'supervisor') {
            if (req.user.station_id !== currentIncident.station_id) {
                return res.status(403).json({ message: 'Supervisor can only update incidents for their assigned station.' });
            }
            incidentStationId = req.user.station_id; // Ensure it stays tied to their station
        }

        const result = await db.query(
            'UPDATE incidents SET title = $1, description = $2, status = $3, priority = $4, station_id = $5, resolved_at = $6, attachments = $7 WHERE id = $8 RETURNING *',
            [title, description, status, priority, incidentStationId, resolved_at, JSON.stringify(allAttachments), id]
        );
        if (result.rows.length === 0) {
            // Clean up new uploads if update failed
            if (req.files) { req.files.forEach(file => fs.unlinkSync(file.path)); }
            return res.status(404).json({ message: 'Incident not found.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        if (req.files) { req.files.forEach(file => fs.unlinkSync(file.path)); }
        res.status(500).json({ message: 'Server Error' });
    }
});

// DELETE an incident
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Retrieve current incident to check permissions
        const currentIncidentResult = await db.query('SELECT reported_by_user_id, station_id, attachments FROM incidents WHERE id = $1', [id]);
        if (currentIncidentResult.rows.length === 0) {
            return res.status(404).json({ message: 'Incident not found.' });
        }
        const currentIncident = currentIncidentResult.rows[0];

        // Authorization check: Admin/Auditor can delete any. Reporter can delete their own. Supervisor can delete their station's.
        if (req.user.role !== 'admin' && req.user.role !== 'manager' && req.user.role !== 'auditor' &&
            req.user.id !== currentIncident.reported_by_user_id &&
            (req.user.role === 'supervisor' && req.user.station_id !== currentIncident.station_id)) {
            return res.status(403).json({ message: 'Access denied: You can only delete your own incidents or incidents from your assigned station.' });
        }

        const result = await db.query('DELETE FROM incidents WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Incident not found.' });
        }

        // Delete associated files from the uploads directory
        const attachmentsToDelete = currentIncident.attachments;
        if (Array.isArray(attachmentsToDelete)) {
            attachmentsToDelete.forEach(filePath => {
                const fullPath = path.join(uploadsDir, filePath.replace('/uploads/', ''));
                if (fs.existsSync(fullPath)) {
                    fs.unlink(fullPath, (err) => {
                        if (err) console.error(`Failed to delete file ${fullPath}:`, err);
                    });
                }
            });
        }

        res.status(204).send();
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

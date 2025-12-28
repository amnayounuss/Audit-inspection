const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { generateAuditPdf } = require('../services/pdfService'); // Import PDF service
const { sendAuditEmail } = require('../services/emailService'); // Import Email service

// Helper function to create CAPA items automatically (placeholder)
const createCapaItemsAutomatically = async (auditId, auditData, auditorId) => {
    // This is a placeholder for actual CAPA generation logic.
    // In a real scenario, you would parse auditData to find non-conformances
    // and automatically create CAPA items.
    console.log(`Checking audit ${auditId} for CAPA items...`);

    // Example: if audit_data contains a specific flag or value
    if (auditData && auditData.hasNonConformance) {
        const capaDescription = "Non-conformance identified during audit.";
        const result = await db.query(
            'INSERT INTO capa_items (audit_id, description, assigned_to, status) VALUES ($1, $2, $3, $4) RETURNING *',
            [auditId, capaDescription, auditorId, 'open']
        );
        console.log('Automatically created CAPA item:', result.rows[0]);
        return result.rows[0];
    }
    console.log('No CAPA items created automatically for this audit.');
    return null;
};


// --- Audit Checklist Routes (Auditor Only) ---
router.post('/', authenticateToken, async (req, res) => {
    if (req.user.role !== 'auditor') {
        return res.status(403).json({ message: 'Access denied: Only auditors can submit audits.' });
    }
    try {
        const { station_id, audit_data, status } = req.body; // status can be 'draft' or 'completed'
        const auditor_id = req.user.id;
        const finalStationId = station_id === '' ? null : station_id;
        
        if (!audit_data) {
            return res.status(400).json({ message: 'Audit data is required.' });
        }

        // The status column needs to be added to the audits table for this to work
        const result = await db.query(
            'INSERT INTO audits (auditor_id, station_id, audit_data, status) VALUES ($1, $2, $3, $4) RETURNING *',
            [auditor_id, finalStationId, audit_data, status || 'completed']
        );
        const newAudit = result.rows[0];

        // --- Post-submission Workflow ---

        // 1. Fetch Auditor and Station Info for PDF and Email
        let auditorInfo = {};
        let stationInfo = {};
        try {
            const auditorResult = await db.query('SELECT email FROM users WHERE id = $1', [auditor_id]);
            if (auditorResult.rows.length > 0) {
                auditorInfo = auditorResult.rows[0];
            }
            if (newAudit.station_id) {
                const stationResult = await db.query('SELECT name FROM stations WHERE id = $1', [newAudit.station_id]);
                if (stationResult.rows.length > 0) {
                    stationInfo = stationResult.rows[0];
                }
            }
        } catch (infoErr) {
            console.error('Error fetching auditor or station info for post-audit processes:', infoErr.message);
            // Continue execution even if info fetching fails
        }


        // 2. Auto-generate PDF
        let pdfFilePath = null;
        try {
            pdfFilePath = await generateAuditPdf(newAudit, auditorInfo, stationInfo);
        } catch (pdfErr) {
            console.error('Error generating audit PDF:', pdfErr.message);
            // Continue execution, but log the error
        }

        // 3. Auto-send email
        if (auditorInfo.email) {
            try {
                const emailSubject = `Audit #${newAudit.id} for ${stationInfo.name || 'N/A'} Completed`;
                const emailBody = `Dear ${auditorInfo.email},\n\nYour audit has been completed and attached as a PDF.\n\nBest regards,\nAudit System`;
                const attachments = pdfFilePath ? [{ filename: `audit_${newAudit.id}.pdf`, path: pdfFilePath }] : [];
                await sendAuditEmail(auditorInfo.email, emailSubject, emailBody, attachments);
            } catch (emailErr) {
                console.error('Error sending audit email:', emailErr.message);
                // Continue execution, but log the error
            }
        } else {
            console.warn('Auditor email not found, skipping email notification.');
        }

        // 4. Create CAPA items automatically
        try {
            await createCapaItemsAutomatically(newAudit.id, newAudit.audit_data, auditor_id);
        } catch (capaErr) {
            console.error('Error creating CAPA items automatically:', capaErr.message);
            // Continue execution, but log the error
        }

        res.status(201).json(newAudit);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.put('/draft/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'auditor') {
        return res.status(403).json({ message: 'Access denied: Only auditors can update audits.' });
    }
    try {
        const { id } = req.params;
        const { audit_data } = req.body;
        const auditor_id = req.user.id;

        const result = await db.query(
            'UPDATE audits SET audit_data = $1 WHERE id = $2 AND auditor_id = $3 AND status = $4 RETURNING *',
            [audit_data, id, auditor_id, 'draft']
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Draft audit not found or you do not have permission to edit it.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});


router.get('/', authenticateToken, async (req, res) => {
    if (req.user.role !== 'auditor') {
        return res.status(403).json({ message: 'Access denied: Only auditors can view audits.' });
    }
    try {
        const auditor_id = req.user.id;
        const result = await db.query(
            'SELECT a.*, s.name as station_name FROM audits a LEFT JOIN stations s ON a.station_id = s.id WHERE a.auditor_id = $1 ORDER BY a.created_at DESC',
            [auditor_id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;

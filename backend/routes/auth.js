const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../config');

// --- Auth Routes ---
router.post('/register', async (req, res) => {
    try {
        const { email, password, role, station_id } = req.body;
        if (!email || !password || !role) {
            return res.status(400).json({ message: 'Email, password, and role are required.' });
        }
        const allowedRoles = ['admin', 'supervisor', 'auditor', 'manager'];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({ message: 'Invalid role specified.' });
        }
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);
        const result = await db.query(
            'INSERT INTO users (email, password_hash, role, station_id) VALUES ($1, $2, $3, $4) RETURNING id, email, role, station_id',
            [email, password_hash, role, station_id]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        if (err.code === '23505') {
            return res.status(409).json({ message: 'User with this email already exists.' });
        }
        res.status(500).json({ message: 'Server Error' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) return res.status(400).json({ message: 'Invalid credentials.' });
        
        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials.' });

        const payload = { id: user.id, role: user.role, station_id: user.station_id, email: user.email };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

        res.cookie('jwtToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
            sameSite: 'strict', // Prevent CSRF attacks
            maxAge: 3600000, // 1 hour
        });

        res.json({ message: "Logged in successfully" });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.post('/logout', (req, res) => {
    res.clearCookie('jwtToken');
    res.json({ message: 'Logged out successfully' });
});

module.exports = router;

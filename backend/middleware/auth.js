const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

const authenticateToken = (req, res, next) => {
    const token = req.cookies.jwtToken;
    if (token == null) return res.status(401).json({ message: 'Unauthorized' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Forbidden' });
        req.user = user;
        next();
    });
};

const isAdmin = (req, res, next) => {
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
        return res.status(403).json({ message: 'Access denied: Admins only.' });
    }
    next();
};

const canAccessScheduledAudits = (req, res, next) => {
    if (req.user.role !== 'admin' && req.user.role !== 'auditor' && req.user.role !== 'manager') {
        return res.status(403).json({ message: 'Access denied: Admins or auditors only.' });
    }
    next();
};

module.exports = {
    authenticateToken,
    isAdmin,
    canAccessScheduledAudits,
};

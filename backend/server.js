require('dotenv').config();
const express = require('express');
const cors = require('cors');

const db = require('./db');

const path = require('path');
const fs = require('fs'); // Node.js File System module

const app = express();
const PORT = process.env.PORT || 3000;


// Middleware
app.use(cors({
    origin: 'http://localhost:3001', // Allow requests from your frontend development server
    credentials: true, // Allow cookies to be sent
}));
app.use(express.json());

// Serve static files from the 'uploads' directory
const uploadsDir = path.join(__dirname, 'uploads');
// Ensure uploads directory exists
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));



const cookieParser = require('cookie-parser');
app.use(cookieParser());


const authRoutes = require('./routes/auth');
app.use('/api', authRoutes);


const usersRoutes = require('./routes/users');
app.use('/api/users', usersRoutes);

const stationsRoutes = require('./routes/stations');
app.use('/api/stations', stationsRoutes);


const scheduledAuditsRoutes = require('./routes/scheduledAudits');
app.use('/api/scheduled-audits', scheduledAuditsRoutes);

const myRosterRoutes = require('./routes/myRoster');
app.use('/api/my-roster', myRosterRoutes);


const auditCategoriesRoutes = require('./routes/auditCategories');
app.use('/api/audit-categories', auditCategoriesRoutes);


const incidentsRoutes = require('./routes/incidents');
app.use('/api/incidents', incidentsRoutes);


const auditsRoutes = require('./routes/audits');
app.use('/api/audits', auditsRoutes);

const evidenceRoutes = require('./routes/evidence');
app.use('/api/evidence', evidenceRoutes);

const meRoutes = require('./routes/me');
app.use('/api/me', meRoutes);


const inspectionsRoutes = require('./routes/inspections');
app.use('/api/inspections', inspectionsRoutes);

const inspectionChecklistCategoriesRoutes = require('./routes/inspectionChecklistCategories');
app.use('/api/inspection-checklist-categories', inspectionChecklistCategoriesRoutes);

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
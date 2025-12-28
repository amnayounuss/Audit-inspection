const pdf = require('html-pdf');
const fs = require('fs');
const path = require('path');

const generateAuditPdf = async (auditData, auditorInfo, stationInfo) => {
    console.log('Generating PDF for audit:', auditData.id);

    // Create some HTML content from the audit data
    const htmlContent = `
        <h1>Audit Report #${auditData.id}</h1>
        <p><strong>Auditor:</strong> ${auditorInfo.email}</p>
        <p><strong>Station:</strong> ${stationInfo.name || 'N/A'}</p>
        <p><strong>Status:</strong> ${auditData.status}</p>
        <p><strong>Date:</strong> ${new Date(auditData.created_at).toLocaleDateString()}</p>
        <h2>Audit Details:</h2>
        <pre>${JSON.stringify(auditData.audit_data, null, 2)}</pre>
        <p>This is an automatically generated audit report.</p>
    `;

    // Define options for pdf generation
    const options = { format: 'Letter' };

    // Define a temporary path to save the PDF
    const tmpDir = '/tmp'; // Or use a more robust temp directory solution
    const fileName = `audit_${auditData.id}.pdf`;
    const pdfFilePath = path.join(tmpDir, fileName);

    return new Promise((resolve, reject) => {
        pdf.create(htmlContent, options).toFile(pdfFilePath, (err, res) => {
            if (err) {
                console.error('Error creating PDF:', err);
                return reject(err);
            }
            console.log(`PDF generated at: ${pdfFilePath}`);
            resolve(pdfFilePath);
        });
    });
};

module.exports = {
    generateAuditPdf,
};

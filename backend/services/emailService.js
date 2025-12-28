const nodemailer = require('nodemailer');

// Configure Nodemailer transporter using environment variables
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_SECURE === 'true', // Use 'true' for 465, 'false' for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const sendAuditEmail = async (to, subject, body, attachments = []) => {
    console.log('Attempting to send email...');

    // Mail options
    const mailOptions = {
        from: process.env.EMAIL_USER, // Sender address
        to: to,                      // List of receivers
        subject: subject,            // Subject line
        html: body,                  // html body
        attachments: attachments,    // Array of attachments
    };

    try {
        let info = await transporter.sendMail(mailOptions);
        console.log('Email sent: %s', info.messageId);
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info)); // Only for ethereal.email testing
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        throw new Error('Failed to send email.');
    }
};

module.exports = {
    sendAuditEmail,
};

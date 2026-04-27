/* ============================================
   RAJMU INTERIORS — BACKEND SERVER
   Handles: WhatsApp, Email, Google Sheets
   ============================================ */

const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const twilio = require('twilio');

// Load environment variables
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ── Serve Frontend Static Files ────────────────────────
// The HTML/CSS/images are one level up from this backend folder
app.use(express.static(path.join(__dirname, '..')));

// ── WhatsApp Setup (Twilio) ────────────────────────────
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER;
const twilioClient = twilio(accountSid, authToken);

// ── Email Setup (Gmail) ────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD, // Use App Password, not regular password
  },
});

// ── Google Sheets Setup ────────────────────────────────
const sheets = google.sheets('v4');
const auth = new google.auth.GoogleAuth({
  keyFile: process.env.GOOGLE_SHEETS_CREDENTIALS_PATH,
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const quotationSheetId = process.env.GOOGLE_SHEETS_ID;
const contactSheetId = process.env.CONTACT_SHEETS_ID;
const sheetName = 'Sheet1';

// ── Form Submission Endpoint ───────────────────────────
app.post('/api/quotation', async (req, res) => {
  try {
    const { name, phone, projectType, service, budget, message } = req.body;

    // Validate required fields
    if (!name || !phone || !projectType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const timestamp = new Date().toISOString();
    const formData = {
      timestamp,
      name,
      phone,
      projectType,
      service: service || 'Not specified',
      budget: budget || 'Not specified',
      message: message || 'No message',
    };

    // 1. Save to Google Sheets ──────────────────────────
    try {
      await saveToGoogleSheets(quotationSheetId, formData);
      console.log('✓ Saved to Quotation Sheets');
    } catch (sheetError) {
      console.error('✗ Google Sheets error:', sheetError.message);
      // Don't block the response if Sheets fails
    }

    // 2. Send WhatsApp Message ──────────────────────────
    try {
      await sendWhatsAppMessage(phone, formData);
      console.log('✓ WhatsApp sent to user');
    } catch (waError) {
      console.error('✗ WhatsApp error:', waError.message);
    }

    // 3. Send WhatsApp to Admin ─────────────────────────
    try {
      await sendWhatsAppMessage(process.env.ADMIN_WHATSAPP, formData, true);
      console.log('✓ WhatsApp sent to admin');
    } catch (waAdminError) {
      console.error('✗ WhatsApp admin error:', waAdminError.message);
    }

    // 4. Send Email to Admin ────────────────────────────
    try {
      await sendEmailToAdmin(formData);
      console.log('✓ Email sent to admin');
    } catch (emailError) {
      console.error('✗ Email error:', emailError.message);
    }

    // Send success response
    res.json({
      success: true,
      message: 'Your quotation request has been received. We will contact you shortly!',
      refId: `QT-${Date.now()}`,
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error processing your request' });
  }
});

// ── Contact Form Endpoint ─────────────────────────────
app.post('/api/contact', async (req, res) => {
  try {
    const { name, phone, email, subject, message } = req.body;

    if (!name || !phone || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const timestamp = new Date().toISOString();
    const formData = {
      timestamp,
      name,
      phone,
      email: email || 'Not specified',
      subject: subject || 'No Subject',
      message,
    };

    // 1. Save to Google Sheets
    try {
      await saveToContactSheets(contactSheetId, formData);
      console.log('✓ Saved to Contact Sheets');
    } catch (sheetError) {
      console.error('✗ Google Sheets error:', sheetError.message);
    }

    // 2. Send Email to Admin
    try {
      await sendContactEmailToAdmin(formData);
      console.log('✓ Contact email sent to admin');
    } catch (emailError) {
      console.error('✗ Email error:', emailError.message);
    }

    res.json({
      success: true,
      message: 'Your message has been sent successfully. We will get back to you soon!',
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error processing your request' });
  }
});

// ── Google Sheets Integration ──────────────────────────
async function saveToGoogleSheets(id, formData) {
  const authClient = await auth.getClient();
  const values = [[
    formData.timestamp,
    formData.name,
    formData.phone,
    formData.projectType,
    formData.service,
    formData.budget,
    formData.message,
  ]];

  const request = {
    spreadsheetId: id,
    range: `${sheetName}!A:G`,
    valueInputOption: 'RAW',
    resource: { values },
    auth: authClient,
  };

  await sheets.spreadsheets.values.append(request);
}

async function saveToContactSheets(id, formData) {
  const authClient = await auth.getClient();
  const values = [[
    formData.timestamp,
    formData.name,
    formData.phone,
    formData.email,
    formData.subject,
    formData.message,
  ]];

  const request = {
    spreadsheetId: id,
    range: `${sheetName}!A:F`,
    valueInputOption: 'RAW',
    resource: { values },
    auth: authClient,
  };

  await sheets.spreadsheets.values.append(request);
}

// ── WhatsApp Message (Twilio) ──────────────────────────
async function sendWhatsAppMessage(toPhone, formData, isAdmin = false) {
  const message = isAdmin
    ? `📋 New Quotation Request\n\n` +
    `Name: ${formData.name}\n` +
    `Phone: ${formData.phone}\n` +
    `Project Type: ${formData.projectType}\n` +
    `Service: ${formData.service}\n` +
    `Budget: ${formData.budget}\n` +
    `Message: ${formData.message}\n\n` +
    `Time: ${new Date(formData.timestamp).toLocaleString('en-IN')}`
    : `✅ Thank you, ${formData.name}!\n\n` +
    `We've received your quotation request. Our team will review it and contact you within 24 hours.\n\n` +
    `Project Type: ${formData.projectType}\n` +
    `Reference ID: QT-${Date.now()}\n\n` +
    `Best regards,\nRajmu Interiors Team\n📞 +91 84897 48984`;

  await twilioClient.messages.create({
    from: whatsappNumber,
    to: `whatsapp:${toPhone}`,
    body: message,
  });
}

// ── Email to Admin ─────────────────────────────────────
async function sendEmailToAdmin(formData) {
  const emailHtml = `
    <h2>New Quotation Request</h2>
    <table border="1" cellpadding="10" style="border-collapse: collapse; width: 100%; max-width: 600px;">
      <tr>
        <td><strong>Received At:</strong></td>
        <td>${new Date(formData.timestamp).toLocaleString('en-IN')}</td>
      </tr>
      <tr>
        <td><strong>Name:</strong></td>
        <td>${formData.name}</td>
      </tr>
      <tr>
        <td><strong>Phone:</strong></td>
        <td><a href="tel:${formData.phone}">${formData.phone}</a></td>
      </tr>
      <tr>
        <td><strong>Project Type:</strong></td>
        <td>${formData.projectType}</td>
      </tr>
      <tr>
        <td><strong>Service Required:</strong></td>
        <td>${formData.service}</td>
      </tr>
      <tr>
        <td><strong>Budget Range:</strong></td>
        <td>${formData.budget}</td>
      </tr>
      <tr>
        <td><strong>Message:</strong></td>
        <td>${formData.message.replace(/\n/g, '<br>')}</td>
      </tr>
    </table>
    <p style="margin-top: 20px; color: #666;">
      <em>This was automatically forwarded from your website quotation form.</em>
    </p>
  `;

  await transporter.sendMail({
    from: process.env.GMAIL_USER,
    to: process.env.ADMIN_EMAIL,
    subject: `New Quotation Request - ${formData.name}`,
    html: emailHtml,
    replyTo: formData.phone,
  });
}

async function sendContactEmailToAdmin(formData) {
  const emailHtml = `
    <h2>New Contact Message</h2>
    <table border="1" cellpadding="10" style="border-collapse: collapse; width: 100%; max-width: 600px;">
      <tr>
        <td><strong>Received At:</strong></td>
        <td>${new Date(formData.timestamp).toLocaleString('en-IN')}</td>
      </tr>
      <tr>
        <td><strong>Name:</strong></td>
        <td>${formData.name}</td>
      </tr>
      <tr>
        <td><strong>Phone:</strong></td>
        <td><a href="tel:${formData.phone}">${formData.phone}</a></td>
      </tr>
      <tr>
        <td><strong>Email:</strong></td>
        <td>${formData.email}</td>
      </tr>
      <tr>
        <td><strong>Subject:</strong></td>
        <td>${formData.subject}</td>
      </tr>
      <tr>
        <td><strong>Message:</strong></td>
        <td>${formData.message.replace(/\n/g, '<br>')}</td>
      </tr>
    </table>
  `;

  await transporter.sendMail({
    from: process.env.GMAIL_USER,
    to: process.env.ADMIN_EMAIL,
    subject: `Contact Form: ${formData.subject} - from ${formData.name}`,
    html: emailHtml,
  });
}

// ── Health Check ───────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

// ── Start Server ───────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✓ Server running on port ${PORT}`);
  console.log(`✓ WhatsApp: ${whatsappNumber}`);
  console.log(`✓ Email: ${process.env.GMAIL_USER}`);
});
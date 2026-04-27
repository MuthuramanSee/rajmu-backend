#!/usr/bin/env node

/* ============================================
   RAJMU INTERIORS — CONFIGURATION TEST SCRIPT
   ============================================ */

require('dotenv').config();
const fs = require('fs');

console.log('\n🔍 Testing Rajmu Interiors Backend Configuration\n');

const tests = [];
let passed = 0;
let failed = 0;

// Test function
function test(name, condition, errorMsg = '') {
  const status = condition ? '✓' : '✗';
  const color = condition ? '\x1b[32m' : '\x1b[31m'; // Green or Red
  const reset = '\x1b[0m';
  
  console.log(`${color}${status}${reset} ${name}`);
  if (!condition && errorMsg) {
    console.log(`  ${color}→ ${errorMsg}${reset}`);
  }
  
  if (condition) passed++;
  else failed++;
}

// ── Environment Variables ──────────────────────────────
console.log('📋 Environment Variables');
console.log('─'.repeat(50));

test('PORT', process.env.PORT, 'Set PORT in .env');
test('NODE_ENV', process.env.NODE_ENV, 'Set NODE_ENV in .env');

// Twilio
console.log('\n🚀 Twilio WhatsApp');
console.log('─'.repeat(50));

test('TWILIO_ACCOUNT_SID', process.env.TWILIO_ACCOUNT_SID, 'Get from twilio.com/console');
test('TWILIO_AUTH_TOKEN', process.env.TWILIO_AUTH_TOKEN, 'Get from twilio.com/console');
test('TWILIO_WHATSAPP_NUMBER', process.env.TWILIO_WHATSAPP_NUMBER, 'Format: whatsapp:+14155238886');
test('ADMIN_WHATSAPP', process.env.ADMIN_WHATSAPP, 'Format: +918489748984');

// Gmail
console.log('\n📧 Gmail Configuration');
console.log('─'.repeat(50));

test('GMAIL_USER', process.env.GMAIL_USER, 'Your Gmail address');
test('GMAIL_APP_PASSWORD', process.env.GMAIL_APP_PASSWORD, 'Generate at myaccount.google.com/security');
test('ADMIN_EMAIL', process.env.ADMIN_EMAIL, 'Email to receive notifications');

// Google Sheets
console.log('\n📊 Google Sheets');
console.log('─'.repeat(50));

test('GOOGLE_SHEETS_ID', process.env.GOOGLE_SHEETS_ID, 'Copy from Sheet URL');

const credPath = process.env.GOOGLE_SHEETS_CREDENTIALS_PATH || './credentials.json';
test('credentials.json exists', fs.existsSync(credPath), `File not found at: ${credPath}`);

if (fs.existsSync(credPath)) {
  try {
    const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    test('credentials.json valid', creds.type === 'service_account', 'Invalid JSON structure');
    test('Service account email', creds.client_email, 'Missing client_email in credentials');
  } catch (e) {
    test('credentials.json valid', false, 'JSON parse error: ' + e.message);
  }
}

// API Configuration
console.log('\n🌐 API Configuration');
console.log('─'.repeat(50));

test('API_URL', process.env.API_URL, 'Set API_URL for frontend');

// Summary
console.log('\n' + '═'.repeat(50));
console.log(`\n📊 Results: ${passed} passed, ${failed} failed\n`);

if (failed === 0) {
  console.log('✅ All configurations look good!\n');
  console.log('Next steps:');
  console.log('  1. npm install');
  console.log('  2. npm start');
  console.log('  3. Test form submission\n');
} else {
  console.log('❌ Some configurations are missing.\n');
  console.log('Please update your .env file and run this script again.\n');
}

// Exit with appropriate code
process.exit(failed > 0 ? 1 : 0);

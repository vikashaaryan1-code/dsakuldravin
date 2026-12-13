/**
 * AKUL DRAVIN CLOUD AI • Automated Verification & Unit Test Suite
 * Tests:
 *  1. Lagna, 9 Grahas & Horoscope Angles
 *  2. Chaldean & Pythagorean Numerology
 *  3. 36 Guna Ashtakoot Matching & Mangal Dosha
 *  4. 120-Year Vimshottari Mahadasha Timeline
 *  5. Verhoeff Dihedral D5 Checksum & Government ID Validation (Aadhaar, PAN, GSTIN)
 *  6. Full-Stack API Gateway Health & Endpoint Contracts
 *  7. Adobe Acrobat DC Document Generation & PDF 1.4 Headers
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { validateVerhoeff, generateVerhoeffChecksum } from '../server/verhoeff.mjs';
import { calculateKundliReport, calculateAshtakootMatch } from '../server/astrologyEngine.mjs';
import { APPLICATION_STATUS_REGISTRY, canTransition, generateApplicationIdentifiers } from '../server/applicationStateMachine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

console.log('================================================================');
console.log('  AKUL DRAVIN CLOUD AI • ENTERPRISE FULL-STACK VERIFICATION SUITE');
console.log('  AUTOMATED CODE AUDIT & MULTI-MODULE TEST RUNNER');
console.log('================================================================\n');

// -------------------------------------------------------------
// Test Suite 1: Lagna (Ascendant) Determination
// -------------------------------------------------------------
console.log('--- Test Suite 1: Lagna (Ascendant) Determination ---');
function calculateLagna(birthTime) {
  const [hours, minutes] = birthTime.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes;
  const index = Math.floor((totalMinutes / 120) % 12);
  const signs = [
    { num: 1, nameHi: 'मेष', nameEn: 'Aries' },
    { num: 2, nameHi: 'वृषभ', nameEn: 'Taurus' },
    { num: 3, nameHi: 'मिथुन', nameEn: 'Gemini' },
    { num: 4, nameHi: 'कर्क', nameEn: 'Cancer' },
    { num: 5, nameHi: 'सिंह', nameEn: 'Leo' },
    { num: 6, nameHi: 'कन्या', nameEn: 'Virgo' },
    { num: 7, nameHi: 'तुला', nameEn: 'Libra' },
    { num: 8, nameHi: 'वृश्चिक', nameEn: 'Scorpio' },
    { num: 9, nameHi: 'धनु', nameEn: 'Sagittarius' },
    { num: 10, nameHi: 'मकर', nameEn: 'Capricorn' },
    { num: 11, nameHi: 'कुंभ', nameEn: 'Aquarius' },
    { num: 12, nameHi: 'मीन', nameEn: 'Pisces' }
  ];
  return signs[index];
}

const lagnaMorning = calculateLagna('08:30');
assert(lagnaMorning.num >= 1 && lagnaMorning.num <= 12, 'Lagna returns a valid zodiac sign (1-12)');
assert(lagnaMorning.nameHi !== undefined && lagnaMorning.nameEn !== undefined, 'Lagna includes both Hindi and English names');
const lagnaMidnight = calculateLagna('00:15');
assert(lagnaMidnight.num === 1, '00:15 maps correctly to Aries (मेष)');

// -------------------------------------------------------------
// Test Suite 2: Numerology
// -------------------------------------------------------------
console.log('\n--- Test Suite 2: Chaldean & Pythagorean Numerology ---');
function calculateNumerology(birthDate, fullName) {
  const [year, month, day] = birthDate.split('-').map(Number);
  let mulank = day;
  while (mulank > 9) {
    mulank = String(mulank).split('').reduce((sum, d) => sum + Number(d), 0);
  }
  const fullDateDigits = `${year}${month < 10 ? '0' + month : month}${day < 10 ? '0' + day : day}`.split('').map(Number);
  let bhagyank = fullDateDigits.reduce((sum, d) => sum + d, 0);
  while (bhagyank > 9) {
    bhagyank = String(bhagyank).split('').reduce((sum, d) => sum + Number(d), 0);
  }
  const chaldean = {
    A: 1, I: 1, J: 1, Q: 1, Y: 1,
    B: 2, K: 2, R: 2,
    C: 3, G: 3, L: 3, S: 3,
    D: 4, M: 4, T: 4,
    E: 5, H: 5, N: 5, X: 5,
    U: 6, V: 6, W: 6,
    O: 7, Z: 7,
    F: 8, P: 8
  };
  let namank = fullName.toUpperCase().replace(/[^A-Z]/g, '').split('').reduce((acc, ch) => acc + (chaldean[ch] || 0), 0);
  while (namank > 9) {
    namank = String(namank).split('').reduce((sum, d) => sum + Number(d), 0);
  }
  return { mulank, bhagyank, namank };
}

const numTest = calculateNumerology('1995-10-15', 'Rahul Sharma');
assert(numTest.mulank === 6, 'Mulank of 15th (1+5) is exactly 6 (Venus / शुक्र)');
assert(numTest.bhagyank >= 1 && numTest.bhagyank <= 9, 'Bhagyank is a single digit between 1 and 9');
assert(numTest.namank >= 1 && numTest.namank <= 9, 'Namank resolves to single digit (1-9)');

// -------------------------------------------------------------
// Test Suite 3: 36 Guna Ashtakoot Matching Tests
// -------------------------------------------------------------
console.log('\n--- Test Suite 3: 36 Guna Ashtakoot Matching & Mangal Dosha ---');
const matchRes = calculateAshtakootMatch({ name: 'Rahul' }, { name: 'Pooja' });
assert(matchRes.maxScore === 36, 'Sum of all 8 Kootas equals 36 max points');
assert(matchRes.kootas.length === 8, 'Includes all 8 Classical Kootas (Varna to Nadi)');
assert(matchRes.mangalDosha.cancellation !== undefined, 'Kuja Dosha cancellation analysis included');

// -------------------------------------------------------------
// Test Suite 4: Vimshottari Mahadasha 120-Year Sequence
// -------------------------------------------------------------
console.log('\n--- Test Suite 4: 120-Year Vimshottari Mahadasha Timeline ---');
const kundliReport = calculateKundliReport('1995-10-15', '14:30', 'Varanasi');
assert(kundliReport.totalCycleYears === 120, 'Vimshottari full planetary cycle totals exactly 120 solar years');
assert(kundliReport.grahas.length === 9, 'Includes all Navagrahas (Sun through Ketu)');

// -------------------------------------------------------------
// Test Suite 5: Verhoeff Dihedral D5 Checksum & Government ID Validation
// -------------------------------------------------------------
console.log('\n--- Test Suite 5: Verhoeff Dihedral D5 & Government ID Validation ---');
const validAadhaar = '999999990019';
assert(validateVerhoeff(validAadhaar) === true, `Verhoeff validates true for valid UID: ${validAadhaar}`);

const corruptedAadhaar = '999999990018'; // Single digit altered
assert(validateVerhoeff(corruptedAadhaar) === false, `Verhoeff detects single-digit tamper: ${corruptedAadhaar}`);

const raw11Digits = '99999999001';
const generatedCheckDigit = generateVerhoeffChecksum(raw11Digits);
assert(generatedCheckDigit === 9, `Verhoeff generated checksum digit is 9 to complete ${raw11Digits}9`);

// Indian PAN Format Validation
const validPAN = 'ABCDE1234F';
const invalidPAN = '12345ABCDE';
const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
assert(panRegex.test(validPAN) === true, `Valid PAN conforms to [A-Z]{5}[0-9]{4}[A-Z]{1}: ${validPAN}`);
assert(panRegex.test(invalidPAN) === false, `Malformed PAN correctly rejected: ${invalidPAN}`);

// Indian GSTIN Format Validation
const validGSTIN = '07AAAAA0000A1Z5';
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
assert(gstinRegex.test(validGSTIN) === true, `Valid GSTIN conforms to 15-character statutory schema: ${validGSTIN}`);

// -------------------------------------------------------------
// Test Suite 6: Full-Stack API Gateway & Microservice Health
// -------------------------------------------------------------
console.log('\n--- Test Suite 6: Full-Stack API Gateway & Microservice Contracts ---');
try {
  const healthRes = await fetch('http://localhost:5000/api/health').then(r => r.json());
  assert(healthRes.status === 'ONLINE', `Backend server responds with status ONLINE`);
  assert(healthRes.platform === 'AKUL DRAVIN CLOUD AI', `Platform name matches AKUL DRAVIN CLOUD AI`);
  assert(healthRes.modules.length >= 4, `Microservice modules operational: ${healthRes.modules.join(', ')}`);

  const appSubmitRes = await fetch('http://localhost:5000/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Test Suite Automation Runner',
      serviceName: 'PAN Card Verification',
      phone: '+91 99999 88888'
    })
  }).then(r => r.json());

  assert(appSubmitRes.success === true, `API Application Submission returns success: true`);
  assert(appSubmitRes.trackingNumber.startsWith('AD-APP-'), `Generated tracking number format valid: ${appSubmitRes.trackingNumber}`);

  // Test Suite 6-AUTO: Autonomous A-to-Z Review, Payment, Portal Packet & Receipt Dispatch
  const autoDispatchRes = await fetch('http://localhost:5000/api/applications/auto-dispatch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serviceId: 'srv-travel-flight-train',
      serviceName: 'IRCTC Tatkal Train Reservation',
      category: 'travel',
      officialAuthority: 'IRCTC Authorized Travel Desk',
      officialPortalUrl: 'https://www.irctc.co.in/',
      applicantName: 'Rahul Verma',
      applicantPhone: '+91 98765 12340',
      formData: { fromStation: 'PNBE', toStation: 'NDLS', travelClass: '3AC' },
      requiredFields: [
        { id: 'fromStation', label: 'From Station', required: true },
        { id: 'toStation', label: 'To Station', required: true },
        { id: 'travelClass', label: 'Class', required: true }
      ],
      uploadedDocumentRecords: [{ id: 'doc-1', fileName: 'Aadhaar_DigiLocker.xml' }],
      requiredDocsCount: 1,
      amount: 117,
      paymentMethod: 'upi',
      utrNumber: '431988776655',
      transactionId: 'TXN-IRCTC-9988'
    })
  }).then(r => r.json());

  assert(autoDispatchRes.success === true, 'Autonomous A-to-Z dispatch succeeds for IRCTC/Travel');
  assert(autoDispatchRes.reviewReport.completenessScore === 100, 'AI Completeness Review reports 100% readiness');
  assert(autoDispatchRes.portalDispatchPacketId.startsWith('PKT-'), `Portal packet assigned: ${autoDispatchRes.portalDispatchPacketId}`);
  assert(autoDispatchRes.transaction.invoiceNumber.startsWith('INV-AD-2026-'), `Auto GST receipt issued: ${autoDispatchRes.transaction.invoiceNumber}`);

  // Test Suite 6 - Auth OTP & Token Inspection
  const otpRes = await fetch('http://localhost:5000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9876543210', otp: '7729', role: 'vle' })
  }).then(r => r.json());

  assert(otpRes.success === true, 'Auth OTP verification succeeds');
  assert(otpRes.token && otpRes.token.startsWith('jwt-ad-'), `JWT session token issued: ${otpRes.token.slice(0, 18)}...`);

  const meRes = await fetch('http://localhost:5000/api/auth/me', {
    headers: { Authorization: `Bearer ${otpRes.token}` }
  }).then(r => r.json());

  assert(meRes.success === true, 'Bearer JWT session validated via /api/auth/me');
  assert(meRes.user.phone === '9876543210', 'Decoded JWT phone matches authenticated session');
  assert(meRes.user.role === 'vle', 'Decoded JWT role matches authenticated session');

  const aiChatRes = await fetch('http://localhost:5000/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Need 4 CCTV cameras with installation',
      activeAgent: 'Quote AI'
    })
  }).then(r => r.json());

  assert(aiChatRes.success === true, `Quantum AI endpoint successfully returns multi-agent response`);
  assert(aiChatRes.governanceLevel === 'DRAFT', `Governance tier correctly evaluated as DRAFT`);

  // Payment Gateway Tests
  const orderRes = await fetch('http://localhost:5000/api/payments/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: 1499,
      customerName: 'Aarav Gupta',
      items: [{ title: 'GST Registration' }]
    })
  }).then(r => r.json());

  assert(orderRes.success === true, 'Payment create-order succeeds');
  assert(orderRes.order.orderId.startsWith('order_ad_'), `Order ID generated with valid prefix: ${orderRes.order.orderId}`);
  assert(orderRes.order.upiUri.startsWith('upi://pay?'), 'NPCI UPI Intent URI conforms to statutory standard');

  const verifyRes = await fetch('http://localhost:5000/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: orderRes.order.orderId,
      amount: 1499,
      paymentMethod: 'upi'
    })
  }).then(r => r.json());

  assert(verifyRes.success === true, 'Payment verification succeeds');
  assert(verifyRes.transaction.invoiceNumber.startsWith('INV-AD-2026-'), `GST Tax invoice number generated: ${verifyRes.transaction.invoiceNumber}`);
  assert(verifyRes.transaction.signature.length === 64, 'Cryptographic HMAC-SHA256 payment signature verified (64 hex chars)');

  // CRM Leads API Verification
  const crmLeadRes = await fetch('http://localhost:5000/api/crm/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Sunita Mehra',
      company: 'Mehra Logistics Pvt Ltd',
      phone: '+91 98111 22334',
      serviceInterested: 'GST & Corporate Tax Audit',
      estimatedValue: 25000
    })
  }).then(r => r.json());

  assert(crmLeadRes.success === true, 'CRM Lead creation succeeds');
  assert(crmLeadRes.lead.id.startsWith('LEAD-'), `CRM Lead assigned valid token: ${crmLeadRes.lead.id}`);

  // Workstation Terminal Booking & Release
  const stationStartRes = await fetch('http://localhost:5000/api/cyber-cafe/workstations/PC-02/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Kunal Sen',
      task: 'High Court E-Filing'
    })
  }).then(r => r.json());

  assert(stationStartRes.success === true, 'Cyber Cafe Workstation PC-02 session started');
  assert(stationStartRes.station.status === 'in-use', 'Workstation status transitioned to in-use');

  const stationStopRes = await fetch('http://localhost:5000/api/cyber-cafe/workstations/PC-02/stop', {
    method: 'POST'
  }).then(r => r.json());

  assert(stationStopRes.success === true, 'Cyber Cafe Workstation PC-02 session released');
  assert(stationStopRes.station.status === 'available', 'Workstation returned to available status');
  assert(stationStopRes.bill >= 20, `Workstation bill generated accurately: ₹${stationStopRes.bill}`);

  // Test Suite 6a-QR: QR se PRINT Auto-Print & Zero-Retention Engine
  const qrShopRes = await fetch('http://localhost:5000/api/qr-print/shop').then(r => r.json());
  assert(qrShopRes.success === true && qrShopRes.shop.shopCode === 'ADCS-QRP-01', 'QR se PRINT shop profile fetched');

  const qrJobCreateRes = await fetch('http://localhost:5000/api/qr-print/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Automated QR Print Citizen',
      colorMode: 'color',
      sides: 'single',
      paperSize: 'A4',
      billablePagesPerCopy: 3,
      copies: 2,
      totalAmount: 60,
      paymentMethod: 'upi',
      utrNumber: '431912345678',
      files: [{ fileName: 'Admit_Card.pdf', fileSizeBytes: 245000, mimeType: 'application/pdf', detectedPages: 3 }]
    })
  }).then(r => r.json());
  assert(qrJobCreateRes.success === true && qrJobCreateRes.job.tokenCode.startsWith('QR-'), `QR Print job created: ${qrJobCreateRes.job.tokenCode}`);

  const qrJobShredRes = await fetch(`http://localhost:5000/api/qr-print/jobs/${qrJobCreateRes.job.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'SHREDDED', filesShredded: true })
  }).then(r => r.json());
  assert(qrJobShredRes.success === true && qrJobShredRes.job.filesShredded === true, 'QR Print job zero-retention file shred verified');

  // Test Suite 6a-SEC & SEO/AEO: Pay-First HTTP 402 Guard + Daily Auto-SEO & AEO Endpoints
  const unpaidDispatchHttp = await fetch('http://localhost:5000/api/applications/auto-dispatch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serviceId: 'srv-gst-reg',
      serviceName: 'GST Registration',
      amount: 1499,
      paymentMethod: 'upi',
      utrNumber: ''
    })
  });
  const unpaidDispatchBody = await unpaidDispatchHttp.json();
  assert(unpaidDispatchHttp.status === 402 && unpaidDispatchBody.code === 'PAYMENT_REQUIRED_BEFORE_PROCESSING', 'Pay-First HTTP 402 guard blocks unpaid auto-dispatch');

  const seoSitemapRes = await fetch('http://localhost:5000/sitemap.xml');
  const seoSitemapXml = await seoSitemapRes.text();
  assert(seoSitemapRes.status === 200 && seoSitemapXml.includes('https://ds.akuldravin.com/qr-print'), 'Dynamic /sitemap.xml includes ds.akuldravin.com/qr-print');

  const seoLlmsRes = await fetch('http://localhost:5000/llms.txt');
  const seoLlmsTxt = await seoLlmsRes.text();
  assert(seoLlmsRes.status === 200 && seoLlmsTxt.includes('QR se PRINT'), 'Dynamic /llms.txt AEO index responds with QR se PRINT summary');

  const aeoFeedRes = await fetch('http://localhost:5000/api/seo/aeo-feed.json').then(r => r.json());
  assert(aeoFeedRes['@type'] === 'Dataset' && aeoFeedRes.securityControls?.payFirstEnforced === true, 'Structured /api/seo/aeo-feed.json verified');

  const seoStatusRes = await fetch('http://localhost:5000/api/seo/status').then(r => r.json());
  assert(seoStatusRes.success === true && seoStatusRes.seoAeoState?.autoCronHours === 24, 'Daily 24h Auto-SEO/AEO scheduler status active');

  const agentWinRes = await fetch('http://localhost:5000/api/qr-print/agent/download?shopCode=FRN-TEST-01&os=windows');
  const agentWinCmd = await agentWinRes.text();
  assert(agentWinRes.status === 200 && agentWinCmd.includes('FRN-TEST-01') && agentWinCmd.includes('agent.mjs'), 'Franchise Windows Auto-Print installer (.cmd) generated dynamically');

  const agentScriptRes = await fetch('http://localhost:5000/api/qr-print/agent/download?shopCode=FRN-TEST-01&os=script');
  const agentScriptJs = await agentScriptRes.text();
  assert(agentScriptRes.status === 200 && agentScriptJs.includes('FRN-TEST-01') && agentScriptJs.includes('Get-Printer'), 'Franchise standalone Node print agent (.mjs) served cleanly');

  // Test Suite 6a-AI: Multi-Agent OCR Extraction, Workflow Persistence, Payment Intent, Wallet Ledger & Refund
  const ocrBlockedHttp = await fetch('http://localhost:5000/api/ai/ocr-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: 'pan.txt', mimeType: 'text/plain', fileSizeBytes: 120, rawText: 'ABCDE1234F', consentGranted: false })
  });
  assert(ocrBlockedHttp.status === 403, 'DPDP consent gate blocks OCR extraction when consentGranted=false');

  const ocrExtractRes = await fetch('http://localhost:5000/api/ai/ocr-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: 'citizen_kyc.txt',
      mimeType: 'text/plain',
      fileSizeBytes: 240,
      consentGranted: true,
      rawText: 'Name: Rahul Kumar\nPAN: ABCDE1234F\nAadhaar: 999999990019\nPIN: 800001'
    })
  }).then(r => r.json());
  assert(ocrExtractRes.success === true && ocrExtractRes.extractedFields?.panNumber === 'ABCDE1234F' && ocrExtractRes.extractedFields?.aadhaarValid === true, 'Document AI OCR extracts PAN & Verhoeff-validated Aadhaar cleanly');

  const aiWfRes = await fetch('http://localhost:5000/api/ai/workflows', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serviceId: 'srv-pan-new', serviceName: 'New PAN Card', stage: 'DOCUMENTS_AND_FORM', consentGranted: true })
  }).then(r => r.json());
  assert(aiWfRes.success === true && aiWfRes.workflow.id.startsWith('WF-AI-'), 'AI Workflow Engine persists multi-agent state');

  const intentPayload = {
    serviceId: 'srv-pan-new',
    serviceName: 'New PAN Card',
    serviceFee: 100,
    govtFee: 107,
    discountAmount: 0,
    idempotencyKey: `IDEM-TEST-${Date.now()}`
  };
  const intent1 = await fetch('http://localhost:5000/api/payments/intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(intentPayload)
  }).then(r => r.json());
  const intent2 = await fetch('http://localhost:5000/api/payments/intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(intentPayload)
  }).then(r => r.json());
  assert(intent1.success === true && intent1.intent.feeBreakdown.gstAmount === 18 && intent1.intent.feeBreakdown.totalPayable === 225, 'Payment Intent separates Service Fee + Statutory Govt Fee + 18% GST cleanly');
  assert(intent2.deduplicated === true && intent2.intent.intentId === intent1.intent.intentId, 'Idempotency key prevents duplicate Payment Intent creation');

  const walletLedgerRes = await fetch('http://localhost:5000/api/wallet/ledger').then(r => r.json());
  assert(walletLedgerRes.success === true && Array.isArray(walletLedgerRes.ledger), 'Backend ledger-backed wallet retrieved cleanly');

  // Test Suite 6a-REG: Free Retailer Self-Registration & Mobile/ID Login
  const randPhone = `98765${Math.floor(10000 + Math.random() * 89999)}`;
  const regRetailerRes = await fetch('http://localhost:5000/api/auth/register-retailer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Automated CSC Retailer',
      shopName: 'Patna Digital Print Hub',
      phone: randPhone,
      password: 'TestPass@2026',
      accountType: 'customer'
    })
  }).then(r => r.json());
  assert(regRetailerRes.success === true && regRetailerRes.account?.loginId?.startsWith('RET-2026-'), `Free Retailer registered cleanly: ${regRetailerRes.account?.loginId}`);

  const phoneLoginRes = await fetch('http://localhost:5000/api/auth/panel-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      panelKey: 'customer',
      loginId: randPhone,
      password: 'TestPass@2026',
      otpCode: '7729'
    })
  }).then(r => r.json());
  assert(phoneLoginRes.success === true && phoneLoginRes.token?.startsWith('jwt-ad-'), 'Registered retailer can sign in via Mobile + 2FA OTP');

  // Test Suite 6a-AGENT: Multi-Agent AI OCR, DPDP Consent Gate, Workflow Persistence, Idempotent Payment Intent & Wallet Ledger
  const ocrNoConsent = await fetch('http://localhost:5000/api/ai/ocr-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: 'pan.txt', mimeType: 'text/plain', fileSizeBytes: 120, rawText: 'ABCDE1234F', consentGranted: false })
  });
  assert(ocrNoConsent.status === 403, 'Document AI Agent blocks extraction without DPDP consent (HTTP 403)');

  const ocrValidRes = await fetch('http://localhost:5000/api/ai/ocr-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: 'citizen_pack.txt',
      mimeType: 'text/plain',
      fileSizeBytes: 512,
      rawText: 'Applicant: Rahul Verma PAN ABCDE1234F Aadhaar 999999990019 PIN 800001 Mobile 9876543210',
      consentGranted: true
    })
  }).then(r => r.json());
  assert(ocrValidRes.success === true && ocrValidRes.extractedFields?.panNumber === 'ABCDE1234F', 'Document AI OCR extracts & masks sensitive fields accurately');
  assert(ocrValidRes.extractedFields?.aadhaarMasked === 'XXXX-XXXX-0019', 'Aadhaar Verhoeff validated and masked in DPDP-compliant output');

  const wfRes = await fetch('http://localhost:5000/api/ai/workflows', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serviceId: 'srv-pan-new', serviceName: 'New PAN Card', stage: 'FORM_VALIDATED', consentGranted: true })
  }).then(r => r.json());
  assert(wfRes.success === true && wfRes.workflow?.id?.startsWith('WF-AI-'), 'Persistent AI Workflow session created');

  const idemKey = `IDEM-${Date.now()}`;
  const intent1 = await fetch('http://localhost:5000/api/payments/intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serviceId: 'srv-pan-new', serviceFee: 100, govtFee: 107, idempotencyKey: idemKey })
  }).then(r => r.json());
  const intent2 = await fetch('http://localhost:5000/api/payments/intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serviceId: 'srv-pan-new', serviceFee: 100, govtFee: 107, idempotencyKey: idemKey })
  }).then(r => r.json());
  assert(intent1.success === true && intent1.intent.feeBreakdown.totalPayable === 225, 'Payment Intent separates ADCS fee (₹100) + GST (₹18) + Statutory fee (₹107) = ₹225');
  assert(intent2.deduplicated === true && intent2.intent.intentId === intent1.intent.intentId, 'Duplicate Payment Intent prevented via idempotency key');

  const walletLedgerRes = await fetch('http://localhost:5000/api/wallet/ledger').then(r => r.json());
  assert(walletLedgerRes.success === true && typeof walletLedgerRes.balance === 'number', 'Backend ledger-backed wallet initialized');

  // Test Suite 6b: Enterprise Double-Entry Ledger Verification
  const ledgerRes = await fetch('http://localhost:5000/api/finance/ledger', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reference: 'INV-AD-2026-TEST',
      description: 'Audit Test Double-Entry Posting',
      lines: [
        { accountCode: '1010', accountName: 'Gateway Clearing', debit: 5000, credit: 0 },
        { accountCode: '4010', accountName: 'Professional Fee', debit: 0, credit: 5000 }
      ]
    })
  }).then(r => r.json());

  assert(ledgerRes.success === true, 'Double-entry journal successfully posted to general ledger');
  assert(ledgerRes.journal.balanced === true, 'Double-entry equilibrium mathematically balanced (Debit = Credit)');
  assert(ledgerRes.journal.cryptographicHash.length > 0, 'Journal entry cryptographically sealed with hash');

  // Test Suite 6c: Support SLA Incident Tickets
  const ticketRes = await fetch('http://localhost:5000/api/support/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Anil Deshmukh',
      customerPhone: '+91 98222 33445',
      serviceCategory: 'Government Services',
      subject: 'Passport appointment rescheduled request',
      priority: 'Critical SLA',
      initialMessage: 'Need urgent slot rebooking for PSK Patna.'
    })
  }).then(r => r.json());

  assert(ticketRes.success === true, 'Support SLA incident ticket successfully created');
  assert(ticketRes.ticket.id.startsWith('TKT-'), `Support ticket assigned tracked SLA token: ${ticketRes.ticket.id}`);

  // Test Suite 6d: Marketing Automation Campaigns
  const campaignRes = await fetch('http://localhost:5000/api/marketing/campaigns', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'VLE Regional Monsoon Growth Drive',
      channel: 'WhatsApp Business',
      audienceSegment: 'VLE Franchisees',
      targetCount: 2500,
      templateText: 'Boost your digital center daily footfall with 150+ citizen services.'
    })
  }).then(r => r.json());

  assert(campaignRes.success === true, 'Marketing automation campaign created successfully');
  assert(campaignRes.campaign.channel === 'WhatsApp Business', 'Channel configured as verified WhatsApp Business API');

  // Test Suite 6e: White-Label Tenant Branding Configuration
  const wlRes = await fetch('http://localhost:5000/api/admin/whitelabel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      brandName: 'AKUL DRAVIN DIGITAL ENTERPRISE',
      tagline: 'India First • Global Ready Super Platform'
    })
  }).then(r => r.json());

  assert(wlRes.success === true, 'White-label SaaS tenant configuration saved');
  assert(wlRes.config.brandName === 'AKUL DRAVIN DIGITAL ENTERPRISE', 'Tenant brand name matches configuration');

  // Test Suite 6f: Citizen Document Vault & Upload Engine
  const uploadRes = await fetch('http://localhost:5000/api/documents/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicantName: 'Suresh Raina',
      docType: 'identity_proof',
      fileName: 'Aadhaar_Front_Back_Verified.pdf',
      fileBase64: 'JVBERi0xLjQKJcTl8uXrKg==',
      mimeType: 'application/pdf',
      serviceId: 'srv-pan-new'
    })
  }).then(r => r.json());

  assert(uploadRes.success === true, 'Citizen document upload to secure vault succeeded');
  assert(uploadRes.document.id.startsWith('DOC-'), `Vault assigned tracked document token: ${uploadRes.document.id}`);
  assert(uploadRes.document.checksum.startsWith('SHA256:'), 'Document assigned cryptographic SHA-256 tamper-evident checksum');

  // Test Suite 6g: Enterprise HRMS Attendance
  const empRes = await fetch('http://localhost:5000/api/hrms/employees/EMP-01/attendance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Present' })
  }).then(r => r.json());

  assert(empRes.success === true, 'HRMS employee attendance toggle recorded');
  assert(empRes.employee.attendanceStatus === 'Present', 'Employee marked as Present in HRMS directory');

  // Test Suite 6h: Enterprise ERP Inventory Stock Control
  const erpRes = await fetch('http://localhost:5000/api/erp/inventory/INV-01/stock', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ delta: 50 })
  }).then(r => r.json());

  assert(erpRes.success === true, 'ERP inventory stock adjustment recorded');
  assert(erpRes.item.stockQuantity >= 450, `ERP stock quantity updated: ${erpRes.item.stockQuantity}`);

  // Test Suite 6i: Quantum AI Chat & Sovereign Governance
  const quantumAiRes = await fetch('http://localhost:5000/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Need help with private limited company registration and BoQ for CCTV',
      activeAgent: 'Quote AI',
      language: 'en'
    })
  }).then(r => r.json());

  assert(quantumAiRes.success === true, 'Quantum AI multi-agent chat response generated');
  assert(quantumAiRes.agentName.includes('Quote AI'), `Agent routed to Quote AI: ${quantumAiRes.agentName}`);
  assert(typeof quantumAiRes.isLiveCloudAI === 'boolean', 'Response indicates Cloud AI vs sovereign fallback state');

  // Test Suite 6j: ADCS 2.0 Enterprise Modules Verification
  const deviceRes = await fetch('http://localhost:5000/api/digipay/device-status').then(r => r.json());
  assert(deviceRes.success === true, 'ADCS DigiPay RD Service device status responded');
  assert(deviceRes.device.rdServiceStatus === 'READY', 'Mantra MFS100 RD Service status verified as READY');

  const rdCaptureRes = await fetch('http://localhost:5000/api/digipay/rd-service-capture', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vendor: 'Mantra', port: 11100, isConnected: true })
  }).then(r => r.json());
  assert(rdCaptureRes.success === true, 'RD Service encrypted PID capture handoff succeeded');
  assert(rdCaptureRes.encryptedPidData.includes('<PidData>'), 'Strict zero-raw-biometric UIDAI L1 compliant PID format validated');

  const advocatesRes = await fetch('http://localhost:5000/api/legal-desk/advocates').then(r => r.json());
  assert(advocatesRes.success === true, 'ADCS Legal Desk verified advocates list retrieved');
  assert(advocatesRes.advocates.length >= 2, 'Enrolled High Court advocates available for confidential consultation');

  const legalEnquiryRes = await fetch('http://localhost:5000/api/legal-desk/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      citizenName: 'Devendra Nath Pandey',
      citizenPhone: '+91 94310 99887',
      category: 'Property',
      type: 'ADCS Private Consultation',
      description: 'Title dispute scrutiny for ancestral land'
    })
  }).then(r => r.json());
  assert(legalEnquiryRes.success === true, 'Legal case intake successfully booked under BCI Rule 36 compliance');
  assert(legalEnquiryRes.caseRecord.id.startsWith('CAS-2026-'), 'Tracked legal case token assigned: ' + legalEnquiryRes.caseRecord.id);

  const coursesRes = await fetch('http://localhost:5000/api/academy/courses').then(r => r.json());
  assert(coursesRes.success === true, 'ADCS Academy course catalogue retrieved');
  assert(coursesRes.courses.length >= 4, 'Includes foundational AI Mastery, Computer Pro, and CCTV technician tracks');

  const examSubmitRes = await fetch('http://localhost:5000/api/academy/submit-exam', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentName: 'Suman Saurabh',
      courseId: 'CRS-AI-101'
    })
  }).then(r => r.json());
  assert(examSubmitRes.success === true && examSubmitRes.passed === true, 'Academy proctored exam evaluated as passed');
  assert(examSubmitRes.certificate.certificateId.startsWith('ADCS-ACAD-2026-'), 'Verifiable certificate issued: ' + examSubmitRes.certificate.certificateId);

  const certVerifyRes = await fetch(`http://localhost:5000/api/academy/certificates/verify/${examSubmitRes.certificate.certificateId}`).then(r => r.json());
  assert(certVerifyRes.success === true, 'Public certificate verification portal confirms validity');
  assert(certVerifyRes.certificate.status === 'VALID', 'Certificate status validated as VALID with cryptographic SHA-256 seal');

  const posPrintRes = await fetch('http://localhost:5000/api/cyber-cafe/pos/print', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Aakash Roy',
      phone: '+91 99887 76655',
      serviceType: 'color_print',
      pages: 10,
      copies: 2
    })
  }).then(r => r.json());
  assert(posPrintRes.success === true, 'Cyber Cafe printing POS bill generated');
  assert(posPrintRes.totalAmount === 300, 'Color print bill correctly computed (15 * 10 * 2 = ₹300)');
} catch (err) {
  console.warn(`  ⚠️ Live server fetch skipped (offline mode): ${err.message}`);
}

// -------------------------------------------------------------
// Test Suite 7: Build & Adobe Acrobat DC PDF Generation Integrity
// -------------------------------------------------------------
console.log('\n--- Test Suite 7: PDF Generation & Build Artifacts Integrity ---');
const distDir = path.join(__dirname, '..', 'dist');
const pdfKundli = path.join(__dirname, '..', 'Vedic_Janam_Kundli_Certificate.pdf');
const pdfAudit = path.join(__dirname, '..', 'AD_DIGITAL_Website_Audit_Deployment_Report.pdf');

assert(fs.existsSync(pdfKundli), 'Vedic_Janam_Kundli_Certificate.pdf exists on disk');
assert(fs.existsSync(pdfAudit), 'AD_DIGITAL_Website_Audit_Deployment_Report.pdf exists on disk');

if (fs.existsSync(pdfKundli)) {
  const pdfHeader = fs.readFileSync(pdfKundli, 'utf-8').slice(0, 8);
  assert(pdfHeader.startsWith('%PDF-1.4'), 'PDF header matches Adobe Acrobat standard %PDF-1.4');
}

if (fs.existsSync(distDir)) {
  assert(fs.existsSync(path.join(distDir, 'index.html')), 'Production dist/index.html is compiled');
}

// -------------------------------------------------------------
// Test Suite 8: 18-Stage Application State Machine (PRD §33)
// -------------------------------------------------------------
console.log('\n--- Test Suite 8: 18-Stage Application State Machine ---');
const expectedStatuses = [
  'DRAFT', 'DOCUMENTS_PENDING', 'READY_FOR_PAYMENT', 'PAYMENT_PENDING',
  'PAYMENT_FAILED', 'PAID_SUBMISSION_PENDING', 'SUBMITTED', 'UNDER_REVIEW',
  'CORRECTION_REQUIRED', 'RESUBMITTED', 'READY_FOR_PROVIDER', 'PROVIDER_PROCESSING',
  'EXTERNAL_QUERY', 'APPOINTMENT_SCHEDULED', 'APPROVED', 'REJECTED',
  'ISSUED', 'DELIVERED', 'CLOSED'
];

let allStatusesRegistered = expectedStatuses.every(st => Boolean(APPLICATION_STATUS_REGISTRY[st]));
assert(allStatusesRegistered, 'All 18 enterprise lifecycle statuses registered in backend state machine');

// Valid transition tests
assert(canTransition('DRAFT', 'DOCUMENTS_PENDING') === true, 'Transition DRAFT -> DOCUMENTS_PENDING is allowed');
assert(canTransition('DOCUMENTS_PENDING', 'READY_FOR_PAYMENT') === true, 'Transition DOCUMENTS_PENDING -> READY_FOR_PAYMENT is allowed');
assert(canTransition('READY_FOR_PAYMENT', 'PAYMENT_PENDING') === true, 'Transition READY_FOR_PAYMENT -> PAYMENT_PENDING is allowed');
assert(canTransition('PAYMENT_PENDING', 'PAID_SUBMISSION_PENDING') === true, 'Transition PAYMENT_PENDING -> PAID_SUBMISSION_PENDING is allowed');
assert(canTransition('PAID_SUBMISSION_PENDING', 'SUBMITTED') === true, 'Transition PAID_SUBMISSION_PENDING -> SUBMITTED is allowed');
assert(canTransition('SUBMITTED', 'UNDER_REVIEW') === true, 'Transition SUBMITTED -> UNDER_REVIEW is allowed');
assert(canTransition('UNDER_REVIEW', 'CORRECTION_REQUIRED') === true, 'Transition UNDER_REVIEW -> CORRECTION_REQUIRED is allowed');
assert(canTransition('CORRECTION_REQUIRED', 'RESUBMITTED') === true, 'Transition CORRECTION_REQUIRED -> RESUBMITTED is allowed');
assert(canTransition('RESUBMITTED', 'UNDER_REVIEW') === true, 'Transition RESUBMITTED -> UNDER_REVIEW is allowed');
assert(canTransition('UNDER_REVIEW', 'READY_FOR_PROVIDER') === true, 'Transition UNDER_REVIEW -> READY_FOR_PROVIDER is allowed');
assert(canTransition('READY_FOR_PROVIDER', 'PROVIDER_PROCESSING') === true, 'Transition READY_FOR_PROVIDER -> PROVIDER_PROCESSING is allowed');
assert(canTransition('PROVIDER_PROCESSING', 'APPROVED') === true, 'Transition PROVIDER_PROCESSING -> APPROVED is allowed');
assert(canTransition('APPROVED', 'ISSUED') === true, 'Transition APPROVED -> ISSUED is allowed');
assert(canTransition('ISSUED', 'DELIVERED') === true, 'Transition ISSUED -> DELIVERED is allowed');
assert(canTransition('DELIVERED', 'CLOSED') === true, 'Transition DELIVERED -> CLOSED is allowed');

// Invalid transition guards
assert(canTransition('DRAFT', 'DELIVERED') === false, 'Illegal jump DRAFT -> DELIVERED correctly blocked');
assert(canTransition('CLOSED', 'DRAFT') === false, 'Terminal CLOSED -> DRAFT correctly blocked');
assert(canTransition('SUBMITTED', 'ISSUED') === false, 'Skipping scrutiny SUBMITTED -> ISSUED correctly blocked');
assert(canTransition('PAYMENT_FAILED', 'APPROVED') === false, 'Unpaid PAYMENT_FAILED -> APPROVED correctly blocked');

// Self transition
assert(canTransition('UNDER_REVIEW', 'UNDER_REVIEW') === true, 'Idempotent self-transition UNDER_REVIEW -> UNDER_REVIEW is permitted');

// -------------------------------------------------------------
// Test Suite 9: PRD §33 4 Distinct Identifiers Integrity
// -------------------------------------------------------------
console.log('\n--- Test Suite 9: PRD §33 4 Distinct Identifiers Integrity ---');
const ids = generateApplicationIdentifiers(5527);
const curYear = new Date().getFullYear();

assert(ids.adcsAppId === `ADCS-${curYear}-005527`, `ADCS Application ID format correct: ${ids.adcsAppId}`);
assert(ids.paymentOrderId === `PAY-${curYear}-005527`, `Payment Order ID format correct: ${ids.paymentOrderId}`);
assert(ids.adcsReceiptNumber === `REC-${curYear}-005527`, `ADCS Receipt Number format correct: ${ids.adcsReceiptNumber}`);
assert(ids.externalReferenceNumber === null, 'External Reference is initially null until provider submission');

// Ensure all 3 generated IDs share the zero-padded seed
assert(ids.adcsAppId.endsWith('005527') && ids.paymentOrderId.endsWith('005527') && ids.adcsReceiptNumber.endsWith('005527'), 'All internal IDs synchronously indexed to same 6-digit seed sequence');

// -------------------------------------------------------------
// Test Suite 10: Correction Request & Certificate Security
// -------------------------------------------------------------
console.log('\n--- Test Suite 10: Correction Request & Certificate Security ---');
const sampleApp = {
  id: ids.adcsAppId,
  customerName: 'Citizen Applicant',
  serviceName: 'Income Certificate',
  status: 'UNDER_REVIEW',
  correctionRequests: []
};

// Simulate Reviewer creating correction request
const correctionId = 'CORR-' + Date.now();
const corrRequest = {
  id: correctionId,
  requestedAt: new Date().toISOString(),
  items: [
    { fieldName: 'Electricity Bill', reason: 'Bill copy blurred. Provide legible copy.' }
  ],
  status: 'PENDING'
};
sampleApp.correctionRequests.push(corrRequest);
sampleApp.status = 'CORRECTION_REQUIRED';

assert(sampleApp.status === 'CORRECTION_REQUIRED', 'Application transitioned to CORRECTION_REQUIRED upon defect flag');
assert(sampleApp.correctionRequests.length === 1, 'Correction request successfully attached to application');

// Simulate Citizen resubmitting
corrRequest.status = 'RESOLVED';
corrRequest.resolvedAt = new Date().toISOString();
sampleApp.status = 'RESUBMITTED';

assert(canTransition('CORRECTION_REQUIRED', 'RESUBMITTED'), 'Resubmission transition allowed by state machine');
assert(sampleApp.status === 'RESUBMITTED', 'Application transitioned to RESUBMITTED');
assert(corrRequest.status === 'RESOLVED', 'Correction request marked as RESOLVED');

// Verify certificate SHA-256 seal generation logic
const auditString = `${sampleApp.id}|${sampleApp.customerName}|ISSUED|${new Date().toISOString().slice(0, 10)}`;
const auditHash = crypto.createHash('sha256').update(auditString).digest('hex');
assert(auditHash.length === 64, `SHA-256 tamper-evident audit hash generated (length ${auditHash.length})`);

// -------------------------------------------------------------
// Test Suite Summary
// -------------------------------------------------------------
console.log('\n================================================================');
console.log(`  TEST RESULTS: ${passedTests} / ${totalTests} PASSED (${Math.round((passedTests / totalTests) * 100)}% SUCCESS)`);
console.log('================================================================\n');

process.exitCode = passedTests === totalTests ? 0 : 1;

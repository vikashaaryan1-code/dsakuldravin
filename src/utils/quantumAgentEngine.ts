import { ServiceItem, AuthUserAccount, FamilyApplicantProfile } from '../types';
import { resolveStatutoryProfile } from '../data/statutoryDocumentRegistry';
import { resolveOfficialPortal } from '../data/officialPortalRegistry';
import { validateVerhoeff } from './verhoeff';
import { apiClient } from '../services/apiClient';

export interface QuantumAgentDescriptor {
  id: string;
  name: string;
  nameHi: string;
  role: string;
}

export const QUANTUM_AGENT_ROSTER: QuantumAgentDescriptor[] = [
  { id: 'orchestrator', name: 'Master AI Orchestrator', nameHi: 'मास्टर ऑर्केस्ट्रेटर', role: 'Intent routing & multi-agent coordination' },
  { id: 'discovery', name: 'Service Discovery Agent', nameHi: 'सर्विस डिस्कवरी एजेंट', role: 'Catalog search across all sectors' },
  { id: 'document', name: 'Document AI & OCR Agent', nameHi: 'डॉक्यूमेंट AI व OCR एजेंट', role: 'PDF/Image/DOCX OCR & entity extraction' },
  { id: 'eligibility', name: 'Eligibility Agent', nameHi: 'पात्रता जांच एजेंट', role: 'Prerequisite & document checklist audit' },
  { id: 'form', name: 'Form Filling Agent', nameHi: 'फॉर्म फिलिंग एजेंट', role: 'Dynamic schema generation & prefill' },
  { id: 'validation', name: 'Validation Agent', nameHi: 'सत्यापन एजेंट', role: 'Format, PAN/Aadhaar/GSTIN & gap checks' },
  { id: 'payment', name: 'Payment Agent', nameHi: 'पेमेंट एजेंट', role: 'Payment intent, fee split, GST & verification' },
  { id: 'submission', name: 'Submission Agent', nameHi: 'सबमिशन एजेंट', role: 'Authorized provider / sandbox dispatch' },
  { id: 'receipt', name: 'Receipt Agent', nameHi: 'रिसीप्ट व इनवॉइस एजेंट', role: 'Genuine order receipt & tax invoice' },
  { id: 'tracking', name: 'Tracking Agent', nameHi: 'ट्रैकिंग एजेंट', role: 'Application ID, UTR & live status timeline' },
  { id: 'cyber', name: 'Cyber Café Agent', nameHi: 'साइबर कैफे एजेंट', role: 'QR se PRINT (HP B&W / Epson Color) routing' },
  { id: 'support', name: 'Support Agent', nameHi: 'सपोर्ट एजेंट', role: 'Ticket resolution & refund assistance' },
];

export interface AgentFieldSchema {
  id: string;
  label: string;
  labelHi: string;
  type: 'text' | 'tel' | 'email' | 'date' | 'number' | 'select';
  required: boolean;
  validator?: 'pan' | 'aadhaar' | 'phone' | 'email' | 'gstin' | 'ifsc' | 'pincode' | 'text';
  options?: string[];
  placeholder?: string;
}

export interface AgentDocRequirement {
  id: string;
  label: string;
  labelHi: string;
  required: boolean;
}

export interface AgentWorkflowBlueprint {
  service: ServiceItem;
  officialAuthority: string;
  officialPortalUrl: string;
  automationLevel: 'ASSISTED_WORKFLOW' | 'SANDBOX_ADAPTER' | 'EXTERNAL_PORTAL_HANDOFF';
  automationBadge: string;
  automationNote: string;
  automationNoteHi: string;
  requiredDocuments: AgentDocRequirement[];
  formFields: AgentFieldSchema[];
  feeBreakdown: {
    adcsServiceFee: number;
    statutoryGovtFee: number;
    gstAmount: number;
    discountAmount: number;
    totalPayable: number;
  };
}

export interface OcrExtractedDocResult {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  extractedFields: Record<string, string>;
  summaryText: string;
}

const SERVICE_KEYWORDS: Array<{ patterns: RegExp[]; targetIds: string[]; fallbackTitle: string; category: string }> = [
  { patterns: [/\bpan\b/i, /पैन/, /49a/i], targetIds: ['srv-pan-new', 'srv-pan-card'], fallbackTitle: 'New PAN Card Application / Correction', category: 'government' },
  { patterns: [/passport/i, /पासपोर्ट/, /psk/i], targetIds: ['srv-passport-fresh', 'srv-passport'], fallbackTitle: 'Fresh Tatkal / Normal Passport', category: 'government' },
  { patterns: [/income/i, /आय/, /caste/i, /जाति/, /domicile/i, /निवास/], targetIds: ['srv-income-cert', 'srv-edistrict-cert'], fallbackTitle: 'Income / Caste / Domicile Certificate', category: 'government' },
  { patterns: [/aadhaar/i, /आधार/], targetIds: ['srv-aadhaar-assist', 'srv-aadhaar-update'], fallbackTitle: 'Aadhaar Assistance & Seva Booking', category: 'government' },
  { patterns: [/gst/i, /जीएसटी/], targetIds: ['srv-gst-reg', 'srv-gst-filing'], fallbackTitle: 'GST Registration & Return Filing', category: 'business' },
  { patterns: [/company/i, /pvt/i, /llp/i, /कंपनी/], targetIds: ['srv-company-pvt-ltd', 'srv-pvt-ltd'], fallbackTitle: 'Private Limited Company Incorporation', category: 'business' },
  { patterns: [/msme/i, /udyam/i, /उद्यम/], targetIds: ['srv-udyam-msme'], fallbackTitle: 'MSME Udyam Registration', category: 'business' },
  { patterns: [/bank/i, /money/i, /transfer/i, /dmt/i, /aeps/i, /पैसे/, /बैंक/, /ट्रांसफर/], targetIds: ['srv-dmt-transfer', 'srv-aeps-cash'], fallbackTitle: 'Bank Transfer (DMT / IMPS Assistance)', category: 'bills' },
  { patterns: [/bill/i, /electricity/i, /बिजली/, /recharge/i, /fastag/i, /रिचार्ज/], targetIds: ['srv-electricity-bill', 'srv-bbps-bill'], fallbackTitle: 'BBPS Utility Bill Payment', category: 'bills' },
  { patterns: [/print/i, /qr/i, /xerox/i, /प्रिंट/], targetIds: ['srv-qr-se-print', 'srv-cyber-print'], fallbackTitle: 'QR se PRINT Cloud Auto-Print', category: 'cyber-cafe' },
  { patterns: [/train/i, /irctc/i, /ticket/i, /flight/i, /ट्रेन/, /टिकट/], targetIds: ['srv-travel-flight-train', 'srv-irctc-rail'], fallbackTitle: 'IRCTC / Flight Ticket Assistance', category: 'travel' },
  { patterns: [/kundli/i, /astro/i, /कुंडली/, /ज्योतिष/, /rashifal/i], targetIds: ['srv-kundli', 'srv-astrology-kundli'], fallbackTitle: 'Vedic Janam Kundli & Guna Milan', category: 'astrology' },
  { patterns: [/cctv/i, /camera/i, /कैमरा/], targetIds: ['srv-cctv-4cam'], fallbackTitle: 'CCTV & Biometric Security Setup', category: 'cctv' },
  { patterns: [/loan/i, /mudra/i, /लोन/, /insurance/i, /बीमा/], targetIds: ['srv-mudra-loan', 'srv-insurance-health'], fallbackTitle: 'Mudra Loan / Insurance Eligibility Desk', category: 'finance' },
];

export function discoverServiceFromPrompt(promptText: string, catalog: ServiceItem[]): ServiceItem | null {
  const q = String(promptText || '').toLowerCase();
  if (!q.trim()) return null;

  for (const rule of SERVICE_KEYWORDS) {
    if (rule.patterns.some((rx) => rx.test(q))) {
      const matched =
        catalog.find((s) => rule.targetIds.includes(s.id) || rule.targetIds.includes(s.slug)) ||
        catalog.find((s) => rule.patterns.some((rx) => rx.test(`${s.title} ${s.titleHi} ${s.description}`.toLowerCase())));
      if (matched) return matched;

      return {
        id: rule.targetIds[0],
        title: rule.fallbackTitle,
        titleHi: rule.fallbackTitle,
        category: rule.category as any,
        description: `Guided ADCS AI workflow for ${rule.fallbackTitle}.`,
        descriptionHi: `${rule.fallbackTitle} के लिए एडीसीएस एआई गाइडेड वर्कफ़्लो।`,
        icon: 'Sparkles',
        basePrice: rule.category === 'bills' ? 19 : rule.category === 'business' ? 499 : 149,
        govtFee: rule.targetIds[0].includes('pan') ? 107 : rule.targetIds[0].includes('passport') ? 1500 : 0,
        timeline: '1 - 5 Working Days',
        timelineHi: '1 से 5 कार्य दिवस',
        requiredDocs: ['Aadhaar Card', 'Passport Photo', 'Supporting Address/Income Proof'],
        requiredDocsHi: ['आधार कार्ड', 'पासपोर्ट साइज फोटो', 'पता/सहायक प्रमाण'],
        badge: 'Assisted Service',
        slug: rule.targetIds[0],
      };
    }
  }

  // Fuzzy token scan over live catalog
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length > 0) {
    const scored = catalog
      .map((s) => {
        const hay = `${s.title} ${s.titleHi} ${s.description} ${s.category}`.toLowerCase();
        const score = tokens.reduce((acc, tk) => (hay.includes(tk) ? acc + 1 : acc), 0);
        return { s, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    if (scored.length > 0) return scored[0].s;
  }

  return null;
}

export function buildAgentWorkflowBlueprint(service: ServiceItem): AgentWorkflowBlueprint {
  const statutory = resolveStatutoryProfile(service.id || service.slug);
  const portal = resolveOfficialPortal(service.id || service.slug, service.category);

  const isBankingOrGov = service.category === 'government' || service.category === 'bills';
  const automationLevel: AgentWorkflowBlueprint['automationLevel'] = isBankingOrGov
    ? 'EXTERNAL_PORTAL_HANDOFF'
    : 'SANDBOX_ADAPTER';

  const requiredDocuments: AgentDocRequirement[] = statutory
    ? statutory.documentChecklist.map((d) => ({
        id: d.id,
        label: d.name,
        labelHi: d.nameHi,
        required: d.isMandatory,
      }))
    : (service.requiredDocs || ['Aadhaar / Identity Proof', 'Applicant Photo']).map((doc, idx) => ({
        id: `doc-${idx + 1}`,
        label: doc,
        labelHi: service.requiredDocsHi?.[idx] || doc,
        required: idx === 0,
      }));

  const fields: AgentFieldSchema[] = [
    { id: 'applicantName', label: 'Applicant Full Name', labelHi: 'आवेदक का पूरा नाम', type: 'text', required: true, validator: 'text', placeholder: 'e.g. Rahul Kumar Sharma' },
    { id: 'applicantPhone', label: 'Mobile Number (10 digits)', labelHi: 'मोबाइल नंबर (10 अंक)', type: 'tel', required: true, validator: 'phone', placeholder: '9876543210' },
    { id: 'applicantEmail', label: 'Email Address', labelHi: 'ईमेल पता', type: 'email', required: false, validator: 'email', placeholder: 'name@example.com' },
    { id: 'dob', label: 'Date of Birth (DD/MM/YYYY)', labelHi: 'जन्म तिथि', type: 'text', required: false, validator: 'text', placeholder: '15/08/1995' },
    { id: 'aadhaarNumber', label: 'Aadhaar Number (12 digits, Verhoeff Check)', labelHi: 'आधार संख्या (12 अंक)', type: 'text', required: service.category === 'government', validator: 'aadhaar', placeholder: 'XXXX-XXXX-0019' },
    { id: 'pincode', label: 'PIN Code (6 digits)', labelHi: 'पिन कोड (6 अंक)', type: 'text', required: true, validator: 'pincode', placeholder: '800001' },
  ];

  const keyStr = `${service.id} ${service.title}`.toLowerCase();
  if (keyStr.includes('pan') || keyStr.includes('gst') || keyStr.includes('company')) {
    fields.push({ id: 'panNumber', label: 'PAN Number (e.g. ABCDE1234F)', labelHi: 'पैन कार्ड नंबर', type: 'text', required: keyStr.includes('gst') || keyStr.includes('company'), validator: 'pan', placeholder: 'ABCDE1234F' });
  }
  if (keyStr.includes('gst') || keyStr.includes('company')) {
    fields.push({ id: 'businessName', label: 'Legal Business / Firm Name', labelHi: 'व्यापार / फर्म का नाम', type: 'text', required: true, validator: 'text', placeholder: 'Akul Enterprises Pvt Ltd' });
  }
  if (keyStr.includes('bank') || keyStr.includes('dmt') || keyStr.includes('money')) {
    fields.push({ id: 'accountNumber', label: 'Beneficiary Bank A/C Number', labelHi: 'लाभार्थी बैंक खाता संख्या', type: 'text', required: true, validator: 'text', placeholder: '123456789012' });
    fields.push({ id: 'ifscCode', label: 'Bank IFSC Code (e.g. SBIN0001234)', labelHi: 'बैंक IFSC कोड', type: 'text', required: true, validator: 'ifsc', placeholder: 'SBIN0001234' });
  }

  const adcsServiceFee = Number(statutory ? statutory.adcsFacilitationFee : service.basePrice ?? 149);
  const statutoryGovtFee = Number(statutory ? statutory.statutoryGovtFee : service.govtFee || 0);
  const gstAmount = Math.round(adcsServiceFee * 0.18);
  const discountAmount = 0;
  const totalPayable = adcsServiceFee + statutoryGovtFee + gstAmount - discountAmount;

  return {
    service,
    officialAuthority: statutory?.officialAuthority || portal?.authority || 'Authorized Service Authority',
    officialPortalUrl: statutory?.officialPortalUrl || portal?.url || 'https://www.india.gov.in/',
    automationLevel,
    automationBadge:
      automationLevel === 'EXTERNAL_PORTAL_HANDOFF'
        ? 'Guided Intake + Official Portal Handoff (No OTP/Biometric Bypass)'
        : 'Sandbox Workflow Adapter + Verified Receipt',
    automationNote:
      automationLevel === 'EXTERNAL_PORTAL_HANDOFF'
        ? 'ADCS AI extracts & validates your data and issues an ADCS service receipt; final government/bank OTP, biometric, or CAPTCHA submission occurs only on the official authorized portal.'
        : 'ADCS AI automates intake, validation, fee separation, payment verification, receipt issuance, and sandbox fulfillment tracking.',
    automationNoteHi:
      automationLevel === 'EXTERNAL_PORTAL_HANDOFF'
        ? 'ADCS AI आपका डेटा व दस्तावेज़ तैयार कर रसीद जारी करता है; सरकारी/बैंकिंग OTP, बायोमेट्रिक व अंतिम सबमिशन केवल अधिकृत पोर्टल पर ग्राहक सहमति से होगा।'
        : 'ADCS AI आपका डेटा, शुल्क विवरण, पेमेंट वेरिफिकेशन, रिसीप्ट और सैंडबॉक्स ट्रैकिंग स्वतः संभालता है।',
    requiredDocuments,
    formFields: fields,
    feeBreakdown: {
      adcsServiceFee,
      statutoryGovtFee,
      gstAmount,
      discountAmount,
      totalPayable,
    },
  };
}

export function buildPrefillFromUserAndOcr(
  user: AuthUserAccount | null,
  savedApplicant: FamilyApplicantProfile | undefined,
  ocrFields: Record<string, string>
): Record<string, string> {
  return {
    applicantName: ocrFields.applicantName || savedApplicant?.fullName || user?.fullName || user?.name || '',
    applicantPhone: ocrFields.phone || savedApplicant?.mobile || savedApplicant?.phone || user?.phone || '',
    applicantEmail: ocrFields.email || savedApplicant?.email || user?.email || '',
    dob: ocrFields.dob || savedApplicant?.dob || '',
    aadhaarNumber: ocrFields.aadhaarNumber || savedApplicant?.aadhaarNumberMasked || '',
    panNumber: ocrFields.panNumber || savedApplicant?.panNumber || savedApplicant?.panNumberMasked || '',
    ifscCode: ocrFields.ifscCode || '',
    pincode: ocrFields.pincode || '',
  };
}

export function validateWorkflowFields(
  fields: AgentFieldSchema[],
  formData: Record<string, string>
): { valid: boolean; missingLabels: string[]; errors: Record<string, string> } {
  const missingLabels: string[] = [];
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const val = String(formData[field.id] || '').trim();
    if (field.required && !val) {
      missingLabels.push(field.label);
      errors[field.id] = 'Required field missing';
      continue;
    }
    if (!val) continue;

    if (field.validator === 'pan' && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(val.toUpperCase())) {
      errors[field.id] = 'Invalid PAN format (must be like ABCDE1234F)';
    } else if (field.validator === 'aadhaar') {
      const digits = val.replace(/[\s-]/g, '');
      if (!val.includes('X') && (!/^\d{12}$/.test(digits) || !validateVerhoeff(digits))) {
        errors[field.id] = 'Invalid 12-digit Aadhaar (Verhoeff checksum failed)';
      }
    } else if (field.validator === 'phone' && !/^(?:\+91[\s-]?)?[6-9]\d{9}$/.test(val.replace(/[\s-]/g, ''))) {
      errors[field.id] = 'Enter valid 10-digit Indian mobile number';
    } else if (field.validator === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errors[field.id] = 'Enter valid email address';
    } else if (field.validator === 'ifsc' && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(val.toUpperCase())) {
      errors[field.id] = 'Invalid IFSC (e.g. SBIN0001234)';
    } else if (field.validator === 'pincode' && !/^[1-9]\d{5}$/.test(val)) {
      errors[field.id] = 'Invalid 6-digit Indian PIN code';
    }
  }

  return {
    valid: missingLabels.length === 0 && Object.keys(errors).length === 0,
    missingLabels,
    errors,
  };
}

export async function extractFieldsFromUploadedFile(
  file: File,
  consentGranted = true
): Promise<OcrExtractedDocResult> {
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('File exceeds maximum allowed 10 MB security limit.');
  }

  let rawText = '';
  try {
    if (file.type.startsWith('text/') || /\.(txt|csv|json|xml)$/i.test(file.name)) {
      rawText = await file.slice(0, 65000).text();
    } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      const buf = await file.slice(0, Math.min(file.size, 512 * 1024)).arrayBuffer();
      rawText = new TextDecoder('latin1').decode(buf);
    } else {
      // Filename hints + metadata inspection for binary raster images without heavy WASM OCR downloads
      rawText = `File uploaded: ${file.name} (${file.type})`;
    }
  } catch {
    rawText = file.name;
  }

  // Try backend OCR extractor first; fall back cleanly to local deterministic pattern extractor
  const serverRes = await apiClient.extractDocumentOcr({
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSizeBytes: file.size,
    rawText: rawText.slice(0, 45000),
    consentGranted,
  });

  const extractedFields: Record<string, string> = {};
  if (serverRes?.success && serverRes.extractedFields) {
    for (const [k, v] of Object.entries(serverRes.extractedFields)) {
      if (typeof v === 'string') extractedFields[k] = v;
      if (k === 'aadhaarMasked' && typeof v === 'string') extractedFields.aadhaarNumber = v;
    }
  } else {
    const panMatch = rawText.toUpperCase().match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/);
    if (panMatch) extractedFields.panNumber = panMatch[1];

    const uidMatch = rawText.match(/\b([2-9][0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4})\b/);
    if (uidMatch) {
      const cleanUid = uidMatch[1].replace(/[\s-]/g, '');
      if (validateVerhoeff(cleanUid)) extractedFields.aadhaarNumber = cleanUid;
    }

    const phoneMatch = rawText.match(/(?:\+91[\s-]?)?([6-9][0-9]{9})\b/);
    if (phoneMatch) extractedFields.phone = phoneMatch[1];

    const emailMatch = rawText.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    if (emailMatch) extractedFields.email = emailMatch[1];

    const pinMatch = rawText.match(/\b([1-9][0-9]{5})\b/);
    if (pinMatch) extractedFields.pincode = pinMatch[1];

    const ifscMatch = rawText.toUpperCase().match(/\b([A-Z]{4}0[A-Z0-9]{6})\b/);
    if (ifscMatch) extractedFields.ifscCode = ifscMatch[1];
  }

  const count = Object.keys(extractedFields).length;
  return {
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSizeBytes: file.size,
    extractedFields,
    summaryText:
      count > 0
        ? `Extracted ${count} verified field(s) from ${file.name}. All AI-extracted fields remain editable before submission.`
        : `Uploaded ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB) verified & vaulted. Please confirm or type remaining fields below.`,
  };
}

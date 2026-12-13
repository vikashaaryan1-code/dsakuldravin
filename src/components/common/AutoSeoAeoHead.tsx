import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface RouteSeoEntry {
  title: string;
  description: string;
  keywords: string;
  breadcrumbName: string;
  faqs: Array<{ q: string; a: string }>;
  howToSteps?: Array<{ name: string; text: string }>;
}

const BASE_URL = 'https://ds.akuldravin.com';

const ROUTE_SEO_MAP: Record<string, RouteSeoEntry> = {
  '/': {
    title: 'Akul Dravin Digital Services (ADCS) — QR se PRINT, A-to-Z Citizen & FinTech Hub | ds.akuldravin.com',
    description:
      'India’s #1 3D Glass A-to-Z Digital Services, QR se PRINT Cloud Auto-Printing, IRCTC, GST, PAN, Aadhaar, Passport, BBPS, AEPS & Cyber Cafe OS with Pay-First security at ds.akuldravin.com.',
    keywords:
      'QR se PRINT, Akul Dravin Digital Services, ADCS, ds.akuldravin.com, Cyber Cafe Auto Print India, A to Z Digital Services, PAN GST IRCTC Passport Portal, FinTech AEPS BBPS, CSC Kendra Bihar India',
    breadcrumbName: 'Home — A-to-Z Digital & FinTech Super Hub',
    faqs: [
      {
        q: 'What is QR se PRINT on ds.akuldravin.com? / QR se PRINT क्या है?',
        a: 'QR se PRINT lets walk-in customers scan a counter QR code, upload PDF/JPG/PNG/DOCX files, auto-count pages, select B&W or Color duplex options, pay securely via UPI/Wallet first, and auto-print on the shop printer without USB drives or WhatsApp.',
      },
      {
        q: 'How does A-to-Z Autonomous Service Workflow work at Akul Dravin Digital Services?',
        a: 'Every service (IRCTC, GST, PAN, Passport, MSME, FSSAI, PM-KISAN, BBPS, Insurance, Astrology) validates required documents with AI completeness check, enforces Pay-First UTR/Wallet security, generates a statutory invoice, and prepares a ready-to-submit handoff packet.',
      },
      {
        q: 'Is payment required before service processing on ds.akuldravin.com?',
        a: 'Yes. All paid services and cloud print jobs enforce strict Pay-First security—both in the UI and via HTTP 402 verification on the backend—before spooling or dispatching.',
      },
      {
        q: 'Why are Cyber Cafe PC workstations and Operator Console login-protected?',
        a: 'For shop security and DPDP Act compliance, PC workstation controls (PC-01 to PC-08) and the Cyber Cafe Operator Desk stay hidden until an authorized operator logs in.',
      },
    ],
    howToSteps: [
      {
        name: 'Select Service or Scan QR se PRINT',
        text: 'Choose any A-to-Z service from the 3D Glass hub or open /qr-print by scanning the counter QR code.',
      },
      {
        name: 'Smart Autofill & AI Completeness Check',
        text: 'Fill customer and document details; the built-in AI reviewer highlights any missing fields or statutory proofs.',
      },
      {
        name: 'Pay-First Verification (UPI / Wallet / UTR)',
        text: 'Complete UPI QR payment, enter UTR, or authorize from your ADCS Wallet before execution begins.',
      },
      {
        name: 'Auto-Dispatch, Print & GST Receipt',
        text: 'Download your official GST invoice, dispatch receipt, or trigger automatic printing on the verified counter queue.',
      },
    ],
  },
  '/qr-print': {
    title: 'QR se PRINT — Scan QR, Pay & Auto-Print Cloud Cyber Cafe System | ds.akuldravin.com',
    description:
      'Scan QR to upload documents from mobile, calculate exact page cost, pay via UPI QR first, and auto-print instantly at Cyber Cafe counters without WhatsApp or USB.',
    keywords:
      'QR se PRINT, scan QR to print, cyber cafe auto print software, cloud print India, PDF page count print calculator, ds.akuldravin.com/qr-print',
    breadcrumbName: 'QR se PRINT',
    faqs: [
      {
        q: 'How do I print a PDF using QR se PRINT?',
        a: 'Open /qr-print, upload PDF/Image/DOCX files, choose B&W/Color, paper size, copies, and page range, pay the exact calculated amount via UPI QR first, and get an instant pickup token + print dispatch.',
      },
      {
        q: 'Who can access the QR se PRINT Operator Print Desk?',
        a: 'Only authenticated Cyber Cafe operators, VLEs, or admins can open the Operator Desk, configure per-page rates, and inspect live print queues.',
      },
    ],
    howToSteps: [
      { name: 'Upload Files', text: 'Select PDF, JPG, PNG, or DOCX files from your phone or PC.' },
      { name: 'Configure Print & Auto-Price', text: 'Pick B&W or Color, duplex, page range, and view instant per-page pricing.' },
      { name: 'Pay via UPI / Wallet', text: 'Scan the dynamic UPI QR and submit UTR to unlock spooling.' },
      { name: 'Instant Print & Receipt', text: 'Queue dispatches automatically to the verified operator printer with receipt.' },
    ],
  },
  '/csc-print-studio': {
    title: 'CSC Print & Photo Studio — Passport Photo Sheet, BG Remover & CR80 PVC Print | ds.akuldravin.com',
    description:
      'Browser-native Passport Photo Maker (4x6 / A4), Smart Background Remover & 20KB-50KB Exam Resizer, Zero-Forgery CR80 PVC Front/Back Slicer, and Epson/HP Auto-Print.',
    keywords:
      'CSC Print Portal India, Passport Photo Sheet Maker 4x6 A4, Photo Background Remover 50KB Exam Resizer, CR80 PVC Card Print Slicer, ADCS CSC Studio',
    breadcrumbName: 'CSC Print & Photo Studio',
    faqs: [
      {
        q: 'Can I make passport photo sheets and remove photo background online without Photoshop?',
        a: 'Yes. /csc-print-studio provides instant 4x6 (8 photos) and A4 (35 photos) Passport Photo generators, background replacement, 20KB/50KB SSC/UPSC JPEG compression, and Pay-First Epson Color auto-printing.',
      },
      {
        q: 'How does CR80 PVC Card Print Slicer ensure security?',
        a: 'ADCS enforces a Zero-Forgery Policy: operators upload ONLY legitimate customer-downloaded Front/Back IDs to align cut marks for Epson Color PVC/A4 printing.',
      },
    ],
  },
  '/login': {
    title: 'Portal Login & Free Retailer Registration | ds.akuldravin.com',
    description:
      'Role-isolated 2FA secured gateway for Free CSC Retailers, Cyber Cafe Operators, VLEs, Distributors, Franchisees, and Admin consoles.',
    keywords: 'ADCS Login, CSC Print Retailer Registration, Cyber Cafe Operator Login, 2FA Portal Gateway',
    breadcrumbName: 'Portal Login & Registration',
    faqs: [
      {
        q: 'Can new retailers register a Free CSC Print ID?',
        a: 'Yes. Open /login or /register, select Free Retailer / Cyber Cafe / VLE / Distributor tier, verify 2FA OTP, and launch the CSC Print Studio immediately.',
      },
    ],
  },
  '/services': {
    title: 'All A-to-Z Digital & Citizen Services (59+ Automated Workflows) | ds.akuldravin.com',
    description:
      'Explore 59+ citizen, government, business, travel, banking, and statutory services with AI completeness check, Pay-First security, and instant invoice generation.',
    keywords:
      'All Digital Services, PAN Card, Aadhaar Update, Passport Tatkal, GST Registration, MSME Udyam, FSSAI, IRCTC Booking, ADCS Services',
    breadcrumbName: 'All A-to-Z Services',
    faqs: [
      {
        q: 'Which government and commercial services are supported?',
        a: 'ADCS covers PAN, Aadhaar, Voter ID, Passport, Driving License, Ayushman Bharat, PM-KISAN, GST, MSME Udyam, FSSAI, Trademark, Class 3 DSC, IRCTC Rail, BBPS Bills, AEPS Banking, Loans, Insurance, and Vedic Astrology.',
      },
    ],
  },
  '/fintech': {
    title: 'Akul Dravin Pay — UPI, AEPS, DMT, BBPS Bills & Soundbox Super App | ds.akuldravin.com',
    description:
      'Unified FinTech super app for instant UPI QR payments, AEPS biometric cash withdrawal, 24x7 DMT money transfer, BBPS utility bill payments, and passbook UTR tracking.',
    keywords: 'Akul Dravin Pay, AEPS, DMT, BBPS, UPI QR, Soundbox, FinTech Super App India',
    breadcrumbName: 'Akul Dravin Pay',
    faqs: [
      {
        q: 'What financial services are available in Akul Dravin Pay?',
        a: 'Scan & Pay UPI, Mobile/Contact DMT, Bank A/C & AEPS biometric cash-out, BBPS electricity/water/gas/FASTag bills, and real-time passbook UTR ledger.',
      },
    ],
  },
  '/government': {
    title: 'Government & Citizen e-Governance Portal — PAN, Voter, Passport, Ration, PM-KISAN | ds.akuldravin.com',
    description:
      'Guided Zero-Bypass e-Governance portal with DPDP Act compliance, smart data prefill, statutory checklist verification, and official portal handoff.',
    keywords: 'e-Governance India, PAN 49A, Passport Seva, Voter NVSP, Income Caste Domicile, Ration Card, PM-KISAN',
    breadcrumbName: 'Government Portals',
    faqs: [
      {
        q: 'Does ADCS bypass government OTPs or CAPTCHAs?',
        a: 'No. ADCS uses 100% DPDP-compliant Zero-Bypass workflows: validating data locally, locking payment first, and handing off cleanly to official portals.',
      },
    ],
  },
  '/cyber-cafe': {
    title: 'Cyber Cafe Cloud OS & High-Speed Printing — Secure Operator Console | ds.akuldravin.com',
    description:
      'Next-generation Cyber Cafe printing, QR se PRINT integration, and login-protected PC workstation control (PC-01 to PC-08) for Indian digital centers.',
    keywords: 'Cyber Cafe Software India, Cyber Cafe Billing OS, QR Printing Cyber Cafe, PC Workstation Management',
    breadcrumbName: 'Cyber Cafe',
    faqs: [
      {
        q: 'How are Cyber Cafe PC sessions secured?',
        a: 'PC workstation grids (PC-01 to PC-08) and counter print queues are strictly hidden behind authenticated operator login.',
      },
    ],
  },
  '/business': {
    title: 'Business, GST, MSME Udyam, FSSAI, Company & DSC Compliance | ds.akuldravin.com',
    description:
      'End-to-end corporate compliance desk: GST Registration & Return Filing, MSME Udyam, FSSAI Food License, Trademark, Private Limited Incorporation, and Class 3 DSC.',
    keywords: 'GST Registration, MSME Udyam, FSSAI License, Trademark Registration, Class 3 DSC, Business Compliance',
    breadcrumbName: 'Business & Tax',
    faqs: [
      {
        q: 'Can businesses automate GST, Udyam, and FSSAI onboarding?',
        a: 'Yes, ADCS provides guided A-to-Z autofill, document validation, Pay-First invoicing, and direct statutory packet preparation.',
      },
    ],
  },
  '/finance': {
    title: 'Loans, Mudra, Vehicle & Health Insurance Advisory Desk | ds.akuldravin.com',
    description:
      'Apply for PM Mudra Loan, Business Loan, Two-Wheeler & Four-Wheeler Insurance, Health Cover, and Term Plans with transparent EMI & statutory tracking.',
    keywords: 'PM Mudra Loan, Business Loan, Motor Insurance, Health Insurance, ADCS Finance',
    breadcrumbName: 'Finance & Insurance',
    faqs: [
      {
        q: 'What loans and insurance products can be processed?',
        a: 'PM Mudra Shishu/Kishore/Tarun loans, MSME business credit, comprehensive motor insurance, and family health insurance.',
      },
    ],
  },
  '/education': {
    title: 'Exam Forms, SSC/UPSC/Railway Recruitment & Scholarship Portal | ds.akuldravin.com',
    description:
      'Error-free online exam form submission, photo/signature resize, admit card download, and NSP/state scholarship verification with instant receipt.',
    keywords: 'Online Exam Form Cyber Cafe, SSC UPSC Railway Form, Scholarship Portal India, Photo Resize Tool',
    breadcrumbName: 'Education & Exams',
    faqs: [
      {
        q: 'Does the education portal check photo and document dimensions?',
        a: 'Yes, the smart workflow validates required marksheets, caste/income certificates, and applicant fields before checkout.',
      },
    ],
  },
  '/travel': {
    title: 'IRCTC Authorized Rail, Flight, Bus & Hotel Booking Desk | ds.akuldravin.com',
    description:
      'Fast IRCTC train ticket booking, Tatkal prep, PNR verification, domestic flights, AC bus tickets, and GST-compliant travel invoices.',
    keywords: 'IRCTC Ticket Booking, Tatkal Train Booking, Flight Booking India, Bus Booking, Travel Desk ADCS',
    breadcrumbName: 'Travel & IRCTC',
    faqs: [
      {
        q: 'How does IRCTC booking work on ADCS?',
        a: 'Enter journey, quota, and passenger details with automatic validation, complete Pay-First settlement, and proceed directly to authorized IRCTC handoff.',
      },
    ],
  },
  '/astrology': {
    title: 'Vedic Astrology, Janam Kundali Milan, Muhurat & Vastu Desk | ds.akuldravin.com',
    description:
      'Authentic Vedic Kundali generation, 36-Guna Ashtakoot Milan, Shubh Muhurat calculation, and printable high-resolution PDF reports.',
    keywords: 'Vedic Astrology, Janam Kundali PDF, Kundali Milan, Shubh Muhurat, ADCS Astrology',
    breadcrumbName: 'Vedic Astrology',
    faqs: [
      {
        q: 'Are Kundali reports printable instantly?',
        a: 'Yes, once payment is verified, reports can be printed directly via QR se PRINT or downloaded with invoice.',
      },
    ],
  },
  '/sectors': {
    title: '17 Digital Governance & Citizen Sectors Directory | ds.akuldravin.com',
    description:
      'Explore all 17 specialized Indian citizen, FinTech, Cyber Cafe, AgriTech, LegalTech, HealthTech, and Enterprise SaaS sectors on ds.akuldravin.com.',
    keywords: '17 Sectors ADCS, Citizen Services Directory, FinTech, AgriTech, LegalTech, HealthTech India',
    breadcrumbName: '17 Sectors',
    faqs: [
      {
        q: 'What are the 17 sectors powered by ADCS?',
        a: 'They span e-Governance, Cyber Cafe & QR Print, Business/Tax, Documents, Utility Bills, Travel/IRCTC, Property, Rental, Construction, CCTV Security, Courier, Loans, Insurance, IT/SaaS, Legal Consulting, Education, and Vedic Astrology.',
      },
    ],
  },
  '/search': {
    title: 'Universal Smart Search — Find Any Service, Form or Portal | ds.akuldravin.com',
    description:
      'Instant AI-assisted search across 17 sectors of citizen, FinTech, QR print, travel, business, and utility workflows.',
    keywords: 'ADCS Search, Find Government Form, Cyber Cafe Service Search',
    breadcrumbName: 'Smart Search',
    faqs: [
      {
        q: 'How fast can I find a service on ds.akuldravin.com?',
        a: 'Press Ctrl+K or open /search to filter any of the 59+ services by keyword, Hindi/English name, or category.',
      },
    ],
  },
};

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const AutoSeoAeoHead: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const readableSlug = cleanPath.replace(/^\/+/, '').replace(/\//g, ' · ').trim() || 'Portal';
    const seo = ROUTE_SEO_MAP[cleanPath] || {
      title: `${readableSlug.toUpperCase()} | Akul Dravin Digital Services (ds.akuldravin.com)`,
      description:
        'Akul Dravin Digital Services (ADCS) — Pay-First secured A-to-Z Citizen, FinTech, IRCTC, GST, and QR se PRINT platform.',
      keywords: 'Akul Dravin Digital Services, ADCS, ds.akuldravin.com, QR se PRINT',
      breadcrumbName: readableSlug,
      faqs: ROUTE_SEO_MAP['/'].faqs,
    };

    const canonicalUrl = `${BASE_URL}${cleanPath === '/' ? '/' : cleanPath}`;
    const todayIso = new Date().toISOString().split('T')[0];

    document.title = seo.title;
    upsertMetaTag('name', 'description', seo.description);
    upsertMetaTag('name', 'keywords', seo.keywords);
    upsertMetaTag('name', 'last-modified', todayIso);
    upsertMetaTag('property', 'og:title', seo.title);
    upsertMetaTag('property', 'og:description', seo.description);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('name', 'twitter:title', seo.title);
    upsertMetaTag('name', 'twitter:description', seo.description);
    upsertLinkTag('canonical', canonicalUrl);

    const graph: Array<Record<string, unknown>> = [
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: seo.title,
        description: seo.description,
        datePublished: '2026-01-01',
        dateModified: todayIso,
        inLanguage: ['en-IN', 'hi-IN'],
        isPartOf: { '@id': `${BASE_URL}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${BASE_URL}/`,
          },
          ...(cleanPath !== '/'
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: seo.breadcrumbName,
                  item: canonicalUrl,
                },
              ]
            : []),
        ],
      },
    ];

    if (seo.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: seo.faqs.map(item => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      });
    }

    if (seo.howToSteps && seo.howToSteps.length > 0) {
      graph.push({
        '@type': 'HowTo',
        '@id': `${canonicalUrl}#howto`,
        name: `${seo.breadcrumbName} — Step-by-Step Guide`,
        description: seo.description,
        totalTime: 'PT2M',
        step: seo.howToSteps.map((st, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          name: st.name,
          text: st.text,
        })),
      });
    }

    if (cleanPath === '/' || cleanPath === '/qr-print') {
      graph.push({
        '@type': 'SoftwareApplication',
        name: 'QR se PRINT & ADCS A-to-Z Automation Suite',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web, Windows, Android, iOS',
        url: `${BASE_URL}/qr-print`,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
      });
    }

    let script = document.getElementById('adcs-dynamic-aeo-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'adcs-dynamic-aeo-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });
  }, [pathname]);

  return null;
};

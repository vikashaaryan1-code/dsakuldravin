export interface OfficialPortalEntry {
  portalName: string;
  authority: string;
  url: string;
  purpose: string;
  statePortals?: Record<string, { name: string; url: string }>;
  complianceNotice: string;
  complianceNoticeHi: string;
}

export const STATE_EDISTRICT_PORTALS: Record<string, { name: string; url: string }> = {
  'Bihar': { name: 'RTPS / ServicePlus Bihar', url: 'https://serviceonline.bihar.gov.in/' },
  'Uttar Pradesh': { name: 'e-District Uttar Pradesh', url: 'https://edistrict.up.gov.in/' },
  'Jharkhand': { name: 'Jharsewa (e-District Jharkhand)', url: 'https://jharsewa.jharkhand.gov.in/' },
  'Delhi': { name: 'e-District Delhi NCT', url: 'https://edistrict.delhigovt.nic.in/' },
  'Maharashtra': { name: 'Aaple Sarkar Maharashtra', url: 'https://aaplesarkar.mahaonline.gov.in/' },
  'Karnataka': { name: 'Seva Sindhu Karnataka', url: 'https://sevasindhu.karnataka.gov.in/' },
  'Rajasthan': { name: 'e-Mitra Rajasthan', url: 'https://emitra.rajasthan.gov.in/' },
  'Madhya Pradesh': { name: 'MP e-District Portal', url: 'https://mpedistrict.gov.in/' },
  'West Bengal': { name: 'e-District West Bengal', url: 'https://edistrict.wb.gov.in/' },
  'Gujarat': { name: 'Digital Gujarat Portal', url: 'https://www.digitalgujarat.gov.in/' },
};

export const OFFICIAL_PORTAL_REGISTRY: Array<{ match: string[]; entry: OfficialPortalEntry }> = [
  {
    match: ['passport'],
    entry: {
      portalName: 'Passport Seva (Ministry of External Affairs)',
      authority: 'Ministry of External Affairs, Govt. of India',
      url: 'https://www.passportindia.gov.in/',
      purpose: 'Normal & Tatkal Passport Filing, Fee Challan & PSK/POPSK Appointment Booking',
      complianceNotice: 'Applicant must complete final OTP login, biometric verification & photograph capture in person at the designated PSK/POPSK.',
      complianceNoticeHi: 'आवेदक को आधिकारिक पासपोर्ट सेवा पोर्टल पर अंतिम OTP सत्यापन एवं पासपोर्ट सेवा केंद्र (PSK) पर बायोमेट्रिक उपस्थित होना अनिवार्य है।',
    },
  },
  {
    match: ['income', 'caste', 'domicile', 'state-certificates', 'birth', 'death'],
    entry: {
      portalName: 'State e-District / ServicePlus Citizen Portal',
      authority: 'State Revenue / Tehsildar / SDM Authority',
      url: 'https://serviceonline.gov.in/',
      purpose: 'Income, Caste, Domicile & Statutory Revenue Certificate Issuance',
      statePortals: STATE_EDISTRICT_PORTALS,
      complianceNotice: 'ADCS prepares verified scans and pre-scrutiny data; final submission & Aadhaar e-Sign/OTP occur directly on the State e-District portal.',
      complianceNoticeHi: 'ADCS केवल दस्तावेज़ जांच एवं डेटा तैयारी में सहायता करता है; अंतिम सबमिशन व OTP राज्य के आधिकारिक e-District पोर्टल पर ही होता है।',
    },
  },
  {
    match: ['aadhaar', 'uidai'],
    entry: {
      portalName: 'myAadhaar (UIDAI)',
      authority: 'Unique Identification Authority of India',
      url: 'https://myaadhaar.uidai.gov.in/',
      purpose: 'Address Update, PVC Order & Demographic Document Update',
      complianceNotice: 'Strict UIDAI compliance: OTP authentication happens solely on myaadhaar.uidai.gov.in. Biometric updates require physical Aadhaar Seva Kendra visit.',
      complianceNoticeHi: 'UIDAI नियमों के अनुसार केवल आवेदक के OTP द्वारा myAadhaar पोर्टल पर ही अपडेट संभव है। बायोमेट्रिक के लिए केंद्र पर जाना आवश्यक है।',
    },
  },
  {
    match: ['eshram', 'labour'],
    entry: {
      portalName: 'e-Shram National Portal',
      authority: 'Ministry of Labour & Employment, Govt. of India',
      url: 'https://eshram.gov.in/',
      purpose: 'Unorganized Worker UAN Registration & PMSBY Cover',
      complianceNotice: 'Aadhaar OTP verification is completed directly by the worker on eshram.gov.in without third-party credential bypass.',
      complianceNoticeHi: 'श्रमिक के आधार-लिंक्ड मोबाइल OTP सत्यापन द्वारा ही आधिकारिक eshram.gov.in पोर्टल पर UAN कार्ड जारी होता है।',
    },
  },
  {
    match: ['ayushman', 'abha', 'pmjay'],
    entry: {
      portalName: 'NHA Beneficiary Portal (PM-JAY)',
      authority: 'National Health Authority, Govt. of India',
      url: 'https://beneficiary.nha.gov.in/',
      purpose: 'Ayushman Bharat ₹5 Lakh Health Cover e-KYC & Card Download',
      complianceNotice: 'Beneficiary eligibility & Aadhaar e-KYC OTP/RD authentication take place directly via NHA Beneficiary Portal.',
      complianceNoticeHi: 'लाभार्थी पात्रता व e-KYC सत्यापन सीधे NHA के आधिकारिक पोर्टल पर OTP या पंजीकृत बायोमेट्रिक से होता है।',
    },
  },
  {
    match: ['voter', 'epic'],
    entry: {
      portalName: 'Voters’ Service Portal (ECI)',
      authority: 'Election Commission of India',
      url: 'https://voters.eci.gov.in/',
      purpose: 'Form 6 New Voter Registration, Form 8 Correction & e-EPIC Download',
      complianceNotice: 'Statutory Form 6/8 verification is conducted directly by the Electoral Registration Officer (ERO) / BLO.',
      complianceNoticeHi: 'मतदाता पंजीकरण व सुधार का अंतिम सत्यापन भारत निर्वाचन आयोग के पोर्टल व ERO/BLO द्वारा किया जाता है।',
    },
  },
  {
    match: ['driving', 'dl', 'parivahan', 'vahan'],
    entry: {
      portalName: 'Parivahan Sewa (Sarathi / Vahan)',
      authority: 'Ministry of Road Transport & Highways (MoRTH)',
      url: 'https://parivahan.gov.in/',
      purpose: 'Learner License, Permanent DL, RC Renewal & Challan Services',
      complianceNotice: 'Driving skill test & Aadhaar contactless e-KYC are governed strictly by State RTO rules on parivahan.gov.in.',
      complianceNoticeHi: 'ड्राइविंग लाइसेंस टेस्ट व RTO अनुमोदन केवल parivahan.gov.in पोर्टल व क्षेत्रीय RTO के अधीन हैं।',
    },
  },
  {
    match: ['ration', 'nfsa'],
    entry: {
      portalName: 'NFSA National Food Security Portal',
      authority: 'Department of Food & Public Distribution',
      url: 'https://nfsa.gov.in/',
      purpose: 'New Ration Card, Member Addition & ONORC Portability',
      complianceNotice: 'Ration entitlement approval rests solely with the District Supply Officer / State Food Department.',
      complianceNoticeHi: 'राशन कार्ड स्वीकृति व यूनिट जोड़ने का अधिकार संबंधित राज्य खाद्य विभाग एवं जिला आपूर्ति अधिकारी के पास है।',
    },
  },
  {
    match: ['gst'],
    entry: {
      portalName: 'GST Common Portal',
      authority: 'Goods and Services Tax Network (GSTN)',
      url: 'https://www.gst.gov.in/',
      purpose: 'GSTIN New Registration (REG-01), GSTR-1/3B Filing & LUT',
      complianceNotice: 'Taxpayer OTP / DSC / EVC authorization occurs directly on gst.gov.in without credential storage.',
      complianceNoticeHi: 'GST पंजीकरण व रिटर्न दाखिल करने हेतु करदाता का OTP/DSC सत्यापन सीधे gst.gov.in पर होता है।',
    },
  },
  {
    match: ['msme', 'udyam'],
    entry: {
      portalName: 'Udyam Registration Portal',
      authority: 'Ministry of MSME, Govt. of India',
      url: 'https://udyamregistration.gov.in/',
      purpose: 'Zero-Fee Statutory MSME Udyam Certificate Generation',
      complianceNotice: 'Udyam portal itself charges zero government fee; ADCS fee covers assisted NIC code classification & documentation.',
      complianceNoticeHi: 'उद्यम पोर्टल पर सरकारी शुल्क शून्य है; ADCS शुल्क केवल सही NIC कोड चयन और दस्तावेज़ सहायता हेतु है।',
    },
  },
  {
    match: ['itr', 'tax', 'income-tax'],
    entry: {
      portalName: 'Income Tax e-Filing Portal',
      authority: 'Income Tax Department, CBDT',
      url: 'https://www.incometax.gov.in/',
      purpose: 'ITR Filing, Form 26AS / AIS Reconciliation & Aadhaar-PAN Linking',
      complianceNotice: 'Final ITR e-Verification (Aadhaar OTP / NetBanking EVC) must be authorized directly by the assessee on incometax.gov.in.',
      complianceNoticeHi: 'ITR दाखिल करने के बाद अंतिम e-Verification करदाता द्वारा स्वयं incometax.gov.in पर OTP/EVC से किया जाता है।',
    },
  },
  {
    match: ['travel', 'train', 'irctc', 'flight', 'bus'],
    entry: {
      portalName: 'IRCTC Next Generation e-Ticketing / Authorized GDS',
      authority: 'Indian Railways (IRCTC) / IATA Authorized Agents',
      url: 'https://www.irctc.co.in/',
      purpose: 'Train Reservation, PNR Status & Travel Assistance',
      complianceNotice: 'Authorized agent booking only; user personal IRCTC credentials or security CAPTCHAs are never automated or bypassed.',
      complianceNoticeHi: 'टिकट बुकिंग केवल अधिकृत एजेंट या यात्री के स्वयं के आधिकारिक पोर्टल लॉगिन के माध्यम से ही की जाती है।',
    },
  },
  {
    match: ['pvt-ltd', 'company', 'incorporat', 'mca', 'llp'],
    entry: {
      portalName: 'MCA V3 Portal (SPICe+)',
      authority: 'Ministry of Corporate Affairs, Govt. of India',
      url: 'https://www.mca.gov.in/',
      purpose: 'Company / LLP Incorporation, DIN Allotment & ROC Compliance',
      complianceNotice: 'ADCS prepares MOA/AOA & SPICe+ payload; DSC e-Sign and MCA OTP authentication are completed directly on mca.gov.in.',
      complianceNoticeHi: 'ADCS द्वारा SPICe+ डेटा तैयार किया जाता है; अंतिम DSC और OTP सत्यापन सीधे mca.gov.in पोर्टल पर होता है।',
    },
  },
  {
    match: ['fssai', 'food'],
    entry: {
      portalName: 'FoSCoS FSSAI Portal',
      authority: 'Food Safety and Standards Authority of India (FSSAI)',
      url: 'https://foscos.fssai.gov.in/',
      purpose: 'Basic Food Registration, State & Central FSSAI License Filing',
      complianceNotice: 'Application package is pre-verified by ADCS; OTP/DSC verification and license fee challan occur directly on foscos.fssai.gov.in.',
      complianceNoticeHi: 'आवेदन दस्तावेज़ ADCS द्वारा जांचे जाते हैं; अंतिम OTP सत्यापन व लाइसेंस जारी foscos.fssai.gov.in पर होता है।',
    },
  },
  {
    match: ['trademark', 'tm', 'brand', 'ipindia'],
    entry: {
      portalName: 'IP India Comprehensive e-Filing (Trademark)',
      authority: 'Controller General of Patents, Designs & Trade Marks',
      url: 'https://ipindiaonline.gov.in/trademarkefiling/',
      purpose: 'TM-A Application Filing, Class Search & MSME Fee Concession',
      complianceNotice: 'Class 3 DSC signing and TM-A portal filing occur on ipindiaonline.gov.in without credential bypass.',
      complianceNoticeHi: 'TM-A आवेदन व Class 3 DSC हस्ताक्षर सीधे ipindiaonline.gov.in पोर्टल पर पूरे होते हैं।',
    },
  },
  {
    match: ['dsc', 'digital-signature', 'token'],
    entry: {
      portalName: 'CCA Licensed e-Mudhra / Capricorn CA Portal',
      authority: 'Controller of Certifying Authorities (CCA)',
      url: 'https://www.cca.gov.in/',
      purpose: 'Class 3 Signing & Encryption DSC Issuance with Video e-KYC',
      complianceNotice: 'Applicant completes live Aadhaar/PAN video e-KYC directly with the CCA-licensed Certifying Authority.',
      complianceNoticeHi: 'आवेदक द्वारा लाइसेंस प्राप्त CA पोर्टल पर लाइव वीडियो e-KYC एवं OTP सत्यापन किया जाता है।',
    },
  },
  {
    match: ['kisan', 'pmkisan'],
    entry: {
      portalName: 'PM-KISAN Samman Nidhi Portal',
      authority: 'Ministry of Agriculture & Farmers Welfare',
      url: 'https://pmkisan.gov.in/',
      purpose: 'Farmer e-KYC, Land Seeding Check & ₹6,000 DBT Beneficiary Status',
      complianceNotice: 'Aadhaar OTP or CSC biometric e-KYC is performed directly on pmkisan.gov.in.',
      complianceNoticeHi: 'किसान सम्मान निधि e-KYC सीधे pmkisan.gov.in पर आधार OTP या बायोमेट्रिक से पूर्ण होता है।',
    },
  },
  {
    match: ['exam', 'admit', 'ssc', 'upsc', 'job', 'education'],
    entry: {
      portalName: 'SSC / UPSC / NTA Official Exam Portal',
      authority: 'Staff Selection Commission / UPSC / NTA',
      url: 'https://ssc.gov.in/',
      purpose: 'Exam Form Pre-Verification, Photo Resizing & Admit Card Assistance',
      complianceNotice: 'Candidate completes official OTR login & final exam submission directly on the recruitment portal.',
      complianceNoticeHi: 'अभ्यर्थी स्वयं आधिकारिक परीक्षा पोर्टल पर OTR लॉगिन व अंतिम सबमिट करते हैं।',
    },
  },
  {
    match: ['bbps', 'bill', 'electricity', 'recharge', 'fastag', 'gas'],
    entry: {
      portalName: 'NPCI Bharat BillPay (BBPS) Network',
      authority: 'National Payments Corporation of India (NPCI)',
      url: 'https://www.bharatbillpay.com/',
      purpose: 'Electricity, Gas, Water, Mobile, DTH & FASTag Bill Clearing',
      complianceNotice: 'Bill settlement receipts carry official BBPS reference IDs and GST breakdown.',
      complianceNoticeHi: 'सभी बिल भुगतान BBPS मानक रेफरेंस नंबर और रसीद के साथ दर्ज होते हैं।',
    },
  },
  {
    match: ['loan', 'mudra', 'finance'],
    entry: {
      portalName: 'JanSamarth / PMMY Mudra Credit Portal',
      authority: 'SIDBI / RBI Regulated Banking Partners',
      url: 'https://www.jansamarth.in/',
      purpose: 'Mudra (Shishu/Kishore/Tarun), MSME & Personal Loan File Preparation',
      complianceNotice: 'Credit sanction and bank KYC verification are executed solely by RBI-regulated partner banks.',
      complianceNoticeHi: 'लोन स्वीकृति व KYC सत्यापन केवल संबंधित बैंक या जनसमर्थ पोर्टल द्वारा किया जाता है।',
    },
  },
  {
    match: ['insurance', 'health', 'motor', 'lic'],
    entry: {
      portalName: 'IRDAI / Partner Insurer Policy Desk',
      authority: 'Insurance Regulatory and Development Authority of India',
      url: 'https://irdai.gov.in/',
      purpose: 'Health Mediclaim, Term Life & Zero-Dep Motor Policy Quotation',
      complianceNotice: 'Policy issuance and KYC verification occur directly with the IRDAI-licensed insurer.',
      complianceNoticeHi: 'बीमा पॉलिसी जारी करने व KYC सत्यापन की प्रक्रिया IRDAI-पंजीकृत बीमा कंपनी द्वारा होती है।',
    },
  },
];

export function resolveOfficialPortal(slugOrTitle: string, state?: string): OfficialPortalEntry | null {
  const key = (slugOrTitle || '').toLowerCase();
  const found = OFFICIAL_PORTAL_REGISTRY.find(item => item.match.some(m => key.includes(m)));
  if (!found) return null;

  const entry = { ...found.entry };
  if (entry.statePortals && state && entry.statePortals[state]) {
    const st = entry.statePortals[state];
    entry.portalName = `${st.name} (${state})`;
    entry.url = st.url;
  }
  return entry;
}

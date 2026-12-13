import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, 
  ShieldCheck, 
  CheckCircle2, 
  MapPin, 
  FileText, 
  UserPlus, 
  ArrowRight, 
  Search, 
  Globe, 
  Smartphone, 
  Award, 
  BookOpen, 
  CreditCard,
  Sparkles,
  ExternalLink,
  Laptop
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../store/AppContext';
import { ADCSLogo } from '../../components/branding';
import { printBrandedADCSDocument } from '../../utils/documentBranding';

export const CSCMainPortalPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast, logAudit } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'schemes' | 'register' | 'locate'>('overview');

  // VLE Registration Form State
  const [tecNumber, setTecNumber] = useState('TEC-2024-90218');
  const [vleName, setVleName] = useState('Dr. Akul Dravin');
  const [vleMobile, setVleMobile] = useState('9876543210');
  const [vleEmail, setVleEmail] = useState('akul.dravin@example.com');
  const [vleState, setVleState] = useState('Bihar');
  const [vleDistrict, setVleDistrict] = useState('Patna');
  const [centerAddress, setCenterAddress] = useState('Shop No. 12, Main Market, Danapur');
  const [regResult, setRegResult] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Center Locator State
  const [searchDistrict, setSearchDistrict] = useState('Patna');
  const [searchPincode, setSearchPincode] = useState('800001');
  const [appliedDistrict, setAppliedDistrict] = useState('Patna');
  const [appliedPincode, setAppliedPincode] = useState('800001');

  const KENDRA_DIRECTORY = [
    { name: 'Akul Dravin Digital Services Kendra', id: '245089123456', vle: 'Rajesh Sharma', addr: 'Shop No. 12, Main Market, Danapur, Patna - 800001', district: 'Patna', pincode: '800001', dist: '0.4 km away', phone: '+91 92882 71791' },
    { name: 'Shree Balaji ADCS Center', id: '245089998124', vle: 'Anand Verma', addr: 'Opposite Block Office, Bailey Road, Patna - 800014', district: 'Patna', pincode: '800014', dist: '1.8 km away', phone: '+91 98351 00221' },
    { name: 'Patna Gramin ADCS Kendra', id: '245081124590', vle: 'Pooja Kumari', addr: 'Near State Bank, Saguna More, Patna - 801503', district: 'Patna', pincode: '801503', dist: '3.2 km away', phone: '+91 94310 88771' },
    { name: 'Mithila ADCS Kendra Hub', id: '245082299101', vle: 'Rameshwar Jha', addr: 'Station Road, Darbhanga - 846004', district: 'Darbhanga', pincode: '846004', dist: 'Hub Center', phone: '+91 98350 11223' },
    { name: 'Muzaffarpur Smart ADCS Hub', id: '245083399202', vle: 'Kavita Singh', addr: 'Motijheel Market, Muzaffarpur - 842001', district: 'Muzaffarpur', pincode: '842001', dist: 'Hub Center', phone: '+91 98350 44556' }
  ];

  const matchedKendras = KENDRA_DIRECTORY.filter(c => {
    const dQuery = appliedDistrict.trim().toLowerCase();
    const pQuery = appliedPincode.trim();
    const dMatch = !dQuery || c.district.toLowerCase().includes(dQuery) || c.addr.toLowerCase().includes(dQuery);
    const pMatch = !pQuery || c.pincode.includes(pQuery);
    return dMatch && pMatch;
  });

  const handleFindCenters = () => {
    setAppliedDistrict(searchDistrict);
    setAppliedPincode(searchPincode);
    const count = KENDRA_DIRECTORY.filter(c => {
      const dQuery = searchDistrict.trim().toLowerCase();
      const pQuery = searchPincode.trim();
      const dMatch = !dQuery || c.district.toLowerCase().includes(dQuery) || c.addr.toLowerCase().includes(dQuery);
      const pMatch = !pQuery || c.pincode.includes(pQuery);
      return dMatch && pMatch;
    }).length;
    showToast(
      count > 0 ? 'Centers Located' : 'No Exact Match',
      count > 0
        ? `Found ${count} authorized ADCS Kendra${count > 1 ? 's' : ''} matching your filter.`
        : 'No centers matched that district & pincode combination. Clear filters to view all hubs.',
      count > 0 ? 'success' : 'info'
    );
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digitsOnly = vleMobile.replace(/\D/g, '');
    if (!tecNumber.trim() || digitsOnly.length !== 10) {
      showToast('Invalid Registration Input', 'Provide a valid TEC certificate number and 10-digit Aadhaar-linked mobile number.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/csc/register-vle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tecNumber: tecNumber.trim(),
          name: vleName.trim(),
          mobile: digitsOnly,
          email: vleEmail.trim(),
          state: vleState.trim(),
          district: vleDistrict.trim(),
          centerAddress: centerAddress.trim()
        })
      }).then(r => r.json()).catch(() => null);

      const generated = res?.registration || {
        refNumber: 'VLE-REG-2026-' + Math.floor(10000 + Math.random() * 90000),
        status: 'SUBMITTED',
        stage: 'Under District Manager Verification',
        submittedAt: new Date().toISOString()
      };

      setRegResult(generated);
      showToast('VLE Application Filed', `Reference No: ${generated.refNumber} generated. Under DM verification.`, 'success');
      logAudit('ADCS Partner Registration', `Submitted application with TEC: ${tecNumber} for ${vleName}`);
      confetti({ particleCount: 80, spread: 60 });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadVleSlip = () => {
    if (!regResult) return;
    printBrandedADCSDocument({
      title: 'ADCS VLE / Kendra Partner Onboarding Acknowledgement',
      documentType: 'VLE ONBOARDING SLIP',
      documentNumber: String(regResult.refNumber || 'VLE-REG'),
      issuedDate: String(regResult.submittedAt || new Date().toLocaleDateString('en-IN')),
      rows: [
        { label: 'TEC Certificate Number', value: tecNumber },
        { label: 'Applicant Name', value: vleName },
        { label: 'Registered Mobile', value: vleMobile },
        { label: 'Kendra Location', value: `${centerAddress}, ${vleDistrict}, ${vleState}` },
        { label: 'Verification Stage', value: String(regResult.stage || 'Under Verification') },
      ],
      notes: [
        'Akul Dravin Digital Services Operations Desk verifies new Kendra premises and TEC credentials prior to activation.',
      ],
      verificationUrl: `${typeof window !== 'undefined' ? window.location.origin : 'https://ds.akuldravin.com'}/track?ref=${encodeURIComponent(String(regResult.refNumber || ''))}`,
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* 1. National Tricolor Strip */}
      <div style={{ height: '4px', background: 'linear-gradient(to right, #FF9933 33%, #FFFFFF 33%, #FFFFFF 66%, #138808 66%)' }} />

      {/* 2. Official ADCS Header */}
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #DCE4EF', padding: '0.8rem 2rem' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
            <ADCSLogo variant="compact" theme="light" height={48} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.2rem', color: '#061A36', letterSpacing: '0.01em' }}>
                AKUL DRAVIN DIGITAL SERVICES
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                ADCS Sovereign Citizen Network • Enterprise Digital Platform
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button
              onClick={() => navigate('/connect/csc')}
              style={{
                background: '#075ACB',
                color: '#FFFFFF',
                border: 'none',
                padding: '0.55rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                boxShadow: '0 4px 12px rgba(7, 90, 203, 0.22)'
              }}
            >
              ADCS Connect Login ➔
            </button>

            <button
              onClick={() => navigate('/digitalseva')}
              style={{
                background: '#061A36',
                color: '#FFFFFF',
                border: 'none',
                padding: '0.55rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              ADCS Portal
            </button>
          </div>
        </div>
      </header>

      {/* 3. Sub-Navigation */}
      <nav style={{ background: '#061A36', color: '#FFFFFF', padding: '0 1rem' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', gap: '1rem', overflowX: 'auto', whiteSpace: 'nowrap', scrollbarWidth: 'none' }}>
          {[
            { id: 'overview', label: 'Ecosystem Overview' },
            { id: 'schemes', label: 'ADCS National Schemes (DigiPay, ABHA, PMFBY)' },
            { id: 'register', label: 'ADCS Partner Registration' },
            { id: 'locate', label: 'Locate Nearest ADCS Kendra' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '3px solid #16A34A' : '3px solid transparent',
                color: activeTab === tab.id ? '#34D399' : '#94A3B8',
                padding: '0.75rem 1rem',
                fontSize: '0.85rem',
                fontWeight: activeTab === tab.id ? 700 : 500,
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* 4. Main Content Area */}
      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '2.5rem 1.5rem' }}>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div>
            {/* Hero Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #061A36 0%, #172554 60%, #16A34A 100%)',
              color: '#FFFFFF',
              borderRadius: '20px',
              padding: '3rem 2.5rem',
              marginBottom: '2.5rem',
              boxShadow: '0 10px 30px rgba(0,0,0,0.15)'
            }}>
              <span style={{ background: '#16A34A', color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '4px', textTransform: 'uppercase' }}>
                Pan-India Sovereign Digital Infrastructure
              </span>
              <h1 style={{ fontSize: '2.4rem', fontWeight: 900, margin: '0.75rem 0 0.5rem', lineHeight: 1.2, color: '#FFFFFF' }}>
                Empowering India Through Akul Dravin Digital Services (ADCS)
              </h1>
              <p style={{ fontSize: '1rem', color: '#CBD5E1', maxWidth: '750px', lineHeight: 1.6, margin: '0 0 1.75rem' }}>
                The sovereign backbone of Digital India. Access hundreds of Central and State citizen services, banking, insurance, telemedicine, and education at your doorstep through authorized ADCS Kendras.
              </p>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <button
                  onClick={() => navigate('/connect/csc')}
                  style={{
                    background: '#FFFFFF',
                    color: '#0F172A',
                    border: 'none',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  Enter ADCS Connect (OAuth SSO) <ArrowRight size={16} />
                </button>
                <button
                  onClick={() => setActiveTab('register')}
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255,255,255,0.3)',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: 'pointer'
                  }}
                >
                  Apply for New ADCS Kendra
                </button>
              </div>
            </div>

            {/* National Statistics Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
              {[
                { label: 'Active ADCS Kendras', val: '5,50,000+', desc: 'Across 28 States & 8 UTs' },
                { label: 'Gram Panchayats Covered', val: '2,50,000+', desc: '100% Rural Penetration' },
                { label: 'Monthly Financial GTV', val: '₹14,500 Cr+', desc: 'AEPS, BBPS & DBT Transfers' },
                { label: 'Women ADCS Entrepreneurs', val: '85,000+', desc: 'Leading Rural Digital Economy' }
              ].map((stat, idx) => (
                <div key={idx} style={{ background: '#FFFFFF', padding: '1.5rem', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>{stat.label}</div>
                  <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#16A34A', margin: '0.3rem 0' }}>{stat.val}</div>
                  <div style={{ fontSize: '0.78rem', color: '#334155' }}>{stat.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SCHEMES TAB */}
        {activeTab === 'schemes' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginBottom: '1.5rem' }}>
              Flagship Citizen Schemes Operational on Akul Dravin Digital Services (ADCS)
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
              {[
                { title: 'Aadhaar UCL (Update Client Lite)', desc: 'Authorized UIDAI demographic update client for mobile linking, address change, and mandatory 10-year PoI/PoA document renewals with 28-digit EID issuance.', tag: 'UIDAI Registrar 206', comm: '₹50 per update', tabKey: 'ucl' },
                { title: 'DigiPay (AEPS & Micro-ATM)', desc: 'Biometric Aadhaar Enabled Payment System allowing cash deposit, cash withdrawal, and mini-statements for all 54 commercial banks.', tag: 'Financial Inclusion', comm: 'Up to ₹15 per tx', tabKey: 'digipay' },
                { title: 'BBPS (Bharat Bill Payment System)', desc: 'NPCI integrated bill payment for electricity DISCOMs, LPG cylinders, water supply, and municipal taxes with zero surcharge and thermal receipt.', tag: 'NPCI Utility', comm: '₹20 per bill', tabKey: 'bbps' },
                { title: 'PM Fasal Bima Yojana (PMFBY)', desc: 'Comprehensive crop insurance coverage against natural calamities for Kharif & Rabi seasons with land Khasra seeding and instant policy slip.', tag: 'Ministry of Agriculture', comm: '₹100 per policy', tabKey: 'pmfby' },
                { title: 'Class 3 Digital Signature (DSC)', desc: 'CCA licensed 2048-bit asymmetric cryptographic certificates programmed into FIPS 140-2 Level 3 USB tokens for GeM, MCA21, and e-tenders.', tag: 'CCA Certifying Authority', comm: '₹250 per token', tabKey: 'dsc' },
                { title: 'IRCTC Railway PRS Ticketing', desc: 'Direct Indian Railways passenger reservation booking, PNR allocation, berth selection, tatkal ticketing, and electronic reservation slips.', tag: 'Indian Railways CRIS', comm: '₹40 AC / ₹20 SL', tabKey: 'irctc' },
                { title: 'Ayushman Bharat ABHA Health Card', desc: 'Creation of 14-digit ABHA IDs and golden cards offering ₹5,00,000 per family per year for secondary and tertiary care hospitalization.', tag: 'Health (NHA / ABDM)', comm: '₹50 per issuance', tabKey: 'abha' },
                { title: 'PM Kisan Samman Nidhi', desc: 'Mandatory biometric eKYC, new farmer enrollment, land seeding verification, and bank DBT seeding for ₹6,000 annual farmer assistance.', tag: 'Agriculture DBT', comm: '₹15 per eKYC', tabKey: 'pmkisan' },
                { title: 'FASTag 2.0 (NETC Toll Services)', desc: 'Instant vehicle RFID tag issuance and balance recharge integrated with NHAI and NPCI national electronic toll collection.', tag: 'NHAI / MoRTH', comm: '₹40 issuance / ₹15 topup', tabKey: 'fastag' },
                { title: 'UTIITSL / NSDL PAN Services', desc: 'Form 49A Indian citizen applications, CSF corrections, AO code assignment, and physical card dispatch with instant coupon tracking.', tag: 'Income Tax Department', comm: '₹50 per application', tabKey: 'pan' },
                { title: 'e-District State Revenue Services', desc: 'Issuance of Domicile (निवास), Caste (जाति), and Income (आय) certificates with digital signatures of Sub-Divisional Magistrates.', tag: 'State Revenue Dept', comm: '₹30 per certificate', tabKey: 'edistrict' },
                { title: 'e-Shram National Worker Card', desc: 'NDUW registration issuing 12-digit UAN cards with ₹2.00 Lakh PMSBY accidental insurance cover for unorganized sector workers.', tag: 'Ministry of Labour', comm: '₹40 per worker', tabKey: 'eshram' },
                { title: 'Tele-Law: Access to Justice', desc: 'Connecting rural citizens with Panel Lawyers of the High Court & State Legal Services Authority via live video bridge consultations.', tag: 'Ministry of Law', comm: 'Free Legal Aid', tabKey: 'telelaw' },
                { title: 'PMGDISHA (Digital Literacy)', desc: 'Pradhan Mantri Gramin Digital Saksharta Abhiyan training 6 crore rural households in computers, smartphones, and online banking.', tag: 'Education (MeitY)', comm: '₹300 per certified candidate', tabKey: 'pmgdisha' },
                { title: 'ADCS Grameen e-Store', desc: 'Hyperlocal e-commerce platform connecting rural grocery shops, farmers, solar equipment, and self-help groups for doorstep delivery.', tag: 'Rural E-Commerce', comm: '₹120 per fulfillment', tabKey: 'estore' }
              ].map((scheme, idx) => (
                <div key={idx} style={{ background: '#FFFFFF', padding: '1.5rem', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#DCFCE7', color: '#166534', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                      {scheme.tag}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16A34A' }}>
                      {scheme.comm}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem' }}>
                    {scheme.title}
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: '#64748B', lineHeight: 1.5, margin: '0 0 1rem' }}>
                    {scheme.desc}
                  </p>
                  <button
                    onClick={() => navigate(`/digitalseva?tab=${scheme.tabKey}`)}
                    style={{
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      padding: '0.45rem 0.9rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      color: '#0F172A',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    Launch on ADCS Portal ➔
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REGISTER ADCS KENDRA TAB */}
        {activeTab === 'register' && (
          <div style={{ maxWidth: '720px', margin: '0 auto' }}>
            <div style={{ background: '#FFFFFF', padding: '2rem', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 15px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ background: '#16A34A', color: '#FFFFFF', padding: '0.5rem', borderRadius: '10px' }}>
                  <FileText size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    ADCS Kendra Partner Registration
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
                    Official application for setting up an authorized Akul Dravin Digital Services Kendra
                  </p>
                </div>
              </div>

              {regResult ? (
                <div style={{ background: '#F0FDF4', border: '1.5px solid #86EFAC', borderRadius: '12px', padding: '1.75rem', textAlign: 'center' }}>
                  <div style={{ width: '56px', height: '56px', background: '#16A34A', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                    <CheckCircle2 size={32} color="#FFFFFF" />
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#166534', margin: '0 0 0.5rem' }}>
                    ADCS Partner Application Submitted Successfully!
                  </h3>
                  <div style={{ fontSize: '1rem', fontFamily: 'monospace', fontWeight: 800, color: '#0F172A', background: '#FFFFFF', padding: '0.65rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', display: 'inline-block', margin: '0.5rem 0' }}>
                    Reference No: {regResult.refNumber}
                  </div>
                  <p style={{ fontSize: '0.85rem', color: '#475569', margin: '0.5rem 0 1.5rem' }}>
                    Status: <strong>{regResult.stage}</strong>. The Akul Dravin Digital Services Operations Desk will verify your center premises within 7 working days.
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleDownloadVleSlip}
                      style={{
                        background: '#0F172A',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.7rem 1.25rem',
                        borderRadius: '8px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Print / Download Onboarding Slip (PDF)
                    </button>
                    <button
                      onClick={() => navigate('/connect/csc')}
                      style={{
                        background: '#16A34A',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.7rem 1.5rem',
                        borderRadius: '8px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Proceed to ADCS Connect Login ➔
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit}>
                  {/* Step 1: TEC Certificate */}
                  <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.35rem' }}>
                      Telecentre Entrepreneur Course (TEC) Certificate Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={tecNumber}
                      onChange={(e) => setTecNumber(e.target.value)}
                      placeholder="e.g. TEC-2024-XXXXX"
                      style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                    />
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '0.3rem' }}>
                      Mandatory as per ADCS Network guidelines. Complete assessment at official CSC Academy / ADCS Kendra training portal.
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                        Applicant Name (As on Aadhaar) *
                      </label>
                      <input
                        type="text"
                        required
                        value={vleName}
                        onChange={(e) => setVleName(e.target.value)}
                        style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                        Mobile Number (Aadhaar Linked) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={vleMobile}
                        onChange={(e) => setVleMobile(e.target.value)}
                        style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                        State *
                      </label>
                      <input
                        type="text"
                        required
                        value={vleState}
                        onChange={(e) => setVleState(e.target.value)}
                        style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                        District *
                      </label>
                      <input
                        type="text"
                        required
                        value={vleDistrict}
                        onChange={(e) => setVleDistrict(e.target.value)}
                        style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      Proposed ADCS Kendra Shop Address (with Geotag Lat/Long) *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={centerAddress}
                      onChange={(e) => setCenterAddress(e.target.value)}
                      style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      width: '100%',
                      background: '#16A34A',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      cursor: 'pointer'
                    }}
                  >
                    {isSubmitting ? 'Submitting Application...' : 'Submit VLE Registration Application ➔'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* LOCATE KENDRA TAB */}
        {activeTab === 'locate' && (
          <div style={{ background: '#FFFFFF', padding: '2rem', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem' }}>
              Locate Your Nearest Authorized ADCS Kendra
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748B', margin: '0 0 1.5rem' }}>
              Search across certified ADCS Kendra partner centers for biometric services, certificates, and DigiPay ATM cashouts.
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
              <input
                type="text"
                value={searchDistrict}
                onChange={(e) => setSearchDistrict(e.target.value)}
                placeholder="Enter District (e.g. Patna)"
                style={{ flex: 1, minWidth: '200px', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
              />
              <input
                type="text"
                value={searchPincode}
                onChange={(e) => setSearchPincode(e.target.value)}
                placeholder="Enter 6-digit Pincode"
                maxLength={6}
                style={{ flex: 1, minWidth: '200px', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
              />
              <button
                type="button"
                onClick={handleFindCenters}
                style={{
                  background: '#0F172A',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.65rem 1.5rem',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Find Centers
              </button>
            </div>

            {/* Center Results */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
              {matchedKendras.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', background: '#F8FAFC', padding: '1.75rem', borderRadius: '12px', border: '1px dashed #CBD5E1', textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '0.4rem' }}>No authorized ADCS Kendra found for "{appliedDistrict}" / "{appliedPincode}"</div>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchDistrict('');
                      setSearchPincode('');
                      setAppliedDistrict('');
                      setAppliedPincode('');
                      showToast('Showing All Kendras', 'Displaying all 5 regional ADCS Kendra hubs.', 'info');
                    }}
                    style={{ background: '#075ACB', color: '#FFFFFF', border: 'none', padding: '0.45rem 1rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    Show All Authorized Kendras
                  </button>
                </div>
              ) : (
                matchedKendras.map((c, idx) => (
                <div key={idx} style={{ background: '#F8FAFC', padding: '1.25rem', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#16A34A', background: '#DCFCE7', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                        Certified Active
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>{c.dist}</span>
                    </div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.25rem' }}>{c.name}</h4>
                    <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: '0.3rem' }}><strong>VLE:</strong> {c.vle} (ID: {c.id})</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '0.75rem' }}>{c.addr}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <a
                      href={`tel:${c.phone}`}
                      style={{
                        flex: 1,
                        background: '#DCFCE7',
                        color: '#166534',
                        textDecoration: 'none',
                        padding: '0.45rem',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        textAlign: 'center'
                      }}
                    >
                      📞 Call VLE
                    </a>
                    <button
                      onClick={() => showToast('Appointment Requested', `Doorstep Seva request dispatched to ${c.vle}.`, 'success')}
                      style={{
                        flex: 1,
                        background: '#16A34A',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.45rem',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Book Visit
                    </button>
                  </div>
                </div>
              ))
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

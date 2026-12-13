import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { printBrandedADCSDocument } from '../utils/documentBranding';
import { ScannableQRImage } from '../components/common/ScannableQRImage';
import { 
  Monitor, 
  Printer, 
  FileText, 
  Clock, 
  CheckCircle2, 
  PlusCircle, 
  Play, 
  Square, 
  Receipt, 
  CreditCard,
  Wifi,
  Sparkles,
  ArrowRight,
  Sliders,
  Download,
  ExternalLink,
  QrCode,
  Lock
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const CyberCafePage: React.FC = () => {
  const { 
    workstations, 
    startWorkstationSession, 
    stopWorkstationSession, 
    printJobs, 
    addPrintJob,
    qrShopConfig,
    qrPrintJobs,
    recordJournalEntry,
    showToast,
    language,
    services,
    openApplyModal,
    openQuantumAI,
    isAuthenticated,
    setRequestedAuthPanel,
    setIsAuthModalOpen
  } = useApp();

  // Booking Modal / Form State
  const [selectedPc, setSelectedPc] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [activeTask, setActiveTask] = useState('Online Exam Form Submission');

  // Print Job Quick Order State
  const [printType, setPrintType] = useState<'B/W Print' | 'Color Print' | 'Scan' | 'Lamination' | 'Spiral Binding'>('Color Print');
  const [pageCount, setPageCount] = useState(5);
  const [copyCount, setCopyCount] = useState(1);
  const [orderCustomerName, setOrderCustomerName] = useState('');
  const [lastCafeReceipt, setLastCafeReceipt] = useState<{
    ref: string;
    customerName: string;
    particulars: string;
    amount: number;
  } | null>(null);

  const rateMap: Record<string, number> = {
    'B/W Print': 3,
    'Color Print': 10,
    'Scan': 5,
    'Lamination': 25,
    'Spiral Binding': 40,
  };

  const calculatedPrintCost = (rateMap[printType] || 5) * pageCount * copyCount;

  const handleStartSession = () => {
    if (!selectedPc || !customerName.trim()) {
      showToast('Customer Name Required', 'Please enter customer name before starting a workstation session.', 'error');
      return;
    }
    startWorkstationSession(selectedPc, customerName.trim(), customerPhone || '+91 98000 00000', activeTask);
    setSelectedPc(null);
    setCustomerName('');
  };

  const handleStopAndBill = (pcId: string, occName?: string) => {
    const bill = stopWorkstationSession(pcId);
    const ref = `WS-${pcId}-${Math.floor(1000 + Math.random() * 9000)}`;
    const baseAmt = Math.round(bill / 1.18);
    const gstAmt = bill - baseAmt;
    recordJournalEntry({
      date: new Date().toISOString().split('T')[0],
      reference: ref,
      description: `Cyber Cafe Workstation ${pcId} Session (${occName || 'Walk-in'})`,
      lines: [
        { accountCode: '1010', accountName: 'ADCS Cash Counter / UPI POS', debit: bill, credit: 0 },
        { accountCode: '4061', accountName: 'Workstation Terminal Hourly Revenue', debit: 0, credit: baseAmt },
        { accountCode: '2010', accountName: 'GST Output Tax Payable (18%)', debit: 0, credit: gstAmt },
      ],
    });
    setLastCafeReceipt({
      ref,
      customerName: occName || 'Walk-in Customer',
      particulars: `Workstation Terminal ${pcId} Usage`,
      amount: bill,
    });
  };

  const handleQueuePrint = () => {
    if (!orderCustomerName.trim()) return;
    addPrintJob({
      type: printType,
      customerName: orderCustomerName.trim(),
      pages: pageCount,
      copies: copyCount,
      ratePerPage: rateMap[printType] || 5,
      totalCost: calculatedPrintCost,
      status: 'Printing',
    });
    const ref = `PRT-${Math.floor(10000 + Math.random() * 90000)}`;
    const baseAmt = Math.round(calculatedPrintCost / 1.18);
    const gstAmt = calculatedPrintCost - baseAmt;
    recordJournalEntry({
      date: new Date().toISOString().split('T')[0],
      reference: ref,
      description: `Cyber Cafe ${printType}: ${pageCount}p x ${copyCount}cp (${orderCustomerName.trim()})`,
      lines: [
        { accountCode: '1010', accountName: 'ADCS Cash Counter / UPI POS', debit: calculatedPrintCost, credit: 0 },
        { accountCode: '4060', accountName: 'Cyber Cafe Print, Scan & Binding Revenue', debit: 0, credit: baseAmt },
        { accountCode: '2010', accountName: 'GST Output Tax Payable (18%)', debit: 0, credit: gstAmt },
      ],
    });
    setLastCafeReceipt({
      ref,
      customerName: orderCustomerName.trim(),
      particulars: `${printType} (${pageCount} pgs x ${copyCount} copies)`,
      amount: calculatedPrintCost,
    });
    setOrderCustomerName('');
  };

  const handleDownloadCafeBill = (receipt: { ref: string; customerName: string; particulars: string; amount: number }) => {
    const baseAmt = Number((receipt.amount / 1.18).toFixed(2));
    const gstAmt = Number((receipt.amount - baseAmt).toFixed(2));
    printBrandedADCSDocument({
      title: 'ADCS Cyber Cafe & Document Production POS Bill',
      documentType: 'CYBER CAFE TAX BILL',
      documentNumber: receipt.ref,
      issuedDate: new Date().toLocaleString('en-IN'),
      rows: [
        { label: 'Customer Name', value: receipt.customerName },
        { label: 'Service Item / Scope', value: receipt.particulars },
        { label: 'General Ledger Sync', value: 'Posted to Double-Entry General Ledger' },
      ],
      amountSummary: {
        subtotal: baseAmt,
        tax: gstAmt,
        total: receipt.amount,
        currency: '₹',
        paymentStatus: 'SETTLED (INCL. 18% GST)',
      },
    });
  };

  return (
    <div className="container-wide" style={{ padding: '2.5rem 1.5rem 4rem' }}>
      {/* 3D Glass Hero Banner */}
      <div className="glass-3d-shell" style={{
        padding: 'clamp(1.75rem, 3.5vw, 3rem) clamp(1.5rem, 3vw, 2.5rem)',
        color: '#FFFFFF',
        marginBottom: '2.5rem',
      }}>
        <img
          src="/banners/qr-auto-print.jpg"
          alt="Cyber Cafe Super System"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.25, pointerEvents: 'none' }}
        />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'rgba(245, 158, 11, 0.2)',
            border: '1px solid #F59E0B',
            borderRadius: '9999px',
            padding: '0.3rem 0.75rem',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: '#F59E0B',
            marginBottom: '1rem',
          }}>
            <Monitor size={14} />
            <span>INTELLIGENT CYBER CAFÉ &amp; WORKSTATION OPERATING SYSTEM</span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.8rem)', fontWeight: 900, marginBottom: '0.75rem', color: '#FFFFFF' }}>
            {language === 'hi' ? 'साइबर कैफ़े एवं ऑनलाइन वर्कस्टेशन' : 'Cyber Café Super System'}
          </h1>
          <p style={{ fontSize: '1rem', color: '#CBD5E1', maxWidth: '640px', lineHeight: 1.6, marginBottom: '1.25rem' }}>
            High-spec internet computer booths, high-DPI laser printing, dual-sided color photocopy, spiral binding, passport photo studio &amp; assisted exam form filling.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                const cafeSvc = services.find((s) => s.category === 'cyber-cafe') || services[0];
                if (cafeSvc) openApplyModal(cafeSvc);
              }}
              className="glass-3d-btn-primary"
            >
              <span>Book Assisted Exam / Typing</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => openQuantumAI('Help me with SSC/UPSC exam photo sizing, online form checklist, or bulk printing options.')}
              className="glass-3d-btn-primary"
            >
              <Sparkles size={16} />
              <span>Ask Cyber AI</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Link to="/cyber-cafe/operator" className="glass-3d-btn-gold">
            <span>Open Operator Console</span>
            <ArrowRight size={18} />
          </Link>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8', textAlign: 'center' }}>
            For Counter Staff &amp; PC Seat Billing
          </div>
        </div>
        </div>
      </div>

      {/* 3D GLASS QR SE PRINT CLOUD AUTO-PRINT BANNER */}
      <div className="glass-3d-shell" style={{ padding: '2rem', color: '#FFFFFF', marginBottom: '2.5rem' }}>
        <img
          src="/banners/csc-photo-pvc.jpg"
          alt="QR se PRINT Cloud Auto Printing"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.18, pointerEvents: 'none' }}
        />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.75rem' }}>
          <div style={{ maxWidth: '680px' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              <span className="badge-gold">
                <QrCode size={13} /> QR se PRINT • AUTO CLOUD PRINTING
              </span>
              <span className="badge-green">
                {qrPrintJobs.length} Cloud Print Jobs Synced
              </span>
            </div>
            <h2 style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.5rem' }}>
              {language === 'hi'
                ? 'QR कोड स्कैन करें, UPI पेमेंट करें और बिना WhatsApp/Pendrive ऑटो-प्रिंट पाएं!'
                : 'Scan Counter QR to Upload, Pay via UPI & Auto-Print Instantly'}
            </h2>
            <p style={{ fontSize: '0.92rem', color: '#CBD5E1', lineHeight: 1.6, marginBottom: '1.25rem' }}>
              {language === 'hi'
                ? `दुकान कोड ${qrShopConfig.shopCode}: ग्राहक मोबाइल से QR स्कैन करके PDF/फोटो अपलोड करें, B&W (₹${qrShopConfig.rates.bwSingle}/pg) या Color (₹${qrShopConfig.rates.colorSingle}/pg) चुनें और तुरंत ऑटो-प्रिंट कराएं।`
                : `Shop ${qrShopConfig.shopCode}: Zero WhatsApp clutter, automatic multi-printer routing, 0% commission direct UPI, and zero-retention auto-delete after printing.`}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <Link to="/qr-print?mode=customer" className="glass-3d-btn-gold">
                <QrCode size={16} />
                <span>{language === 'hi' ? 'QR से प्रिंट करें (ग्राहक)' : 'Launch Scan & Auto-Print'}</span>
              </Link>
              <Link to="/qr-print?mode=operator" className="glass-3d-btn-primary">
                <Printer size={16} />
                <span>{language === 'hi' ? 'शॉप QR पोस्टर व प्रिंट एजेंट' : 'Counter QR & Print Agent'}</span>
              </Link>
              <Link to="/csc-print-studio" className="glass-3d-btn-primary" style={{ borderColor: '#F3D477' }}>
                <Sparkles size={16} />
                <span>{language === 'hi' ? 'पासपोर्ट फोटो, BG रिमूवर व PVC स्टूडियो' : 'CSC Photo, BG Remover & PVC Studio'}</span>
              </Link>
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <ScannableQRImage
              value={`${typeof window !== 'undefined' ? window.location.origin : 'https://ds.akuldravin.com'}/qr-print?mode=customer&shop=${encodeURIComponent(qrShopConfig.shopCode)}`}
              size={148}
              caption={`${qrShopConfig.shopCode} • Scan to Print`}
            />
          </div>
        </div>
      </div>

      {/* Cyber Cafe Services Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '1.25rem',
        marginBottom: '3rem',
      }}>
        {[
          { title: 'Dedicated PC Workstation', rate: '₹40 / hour', desc: 'Gigabit fiber connection, scanner access, webcam for video interviews.', icon: <Monitor size={22} color="#075ACB" /> },
          { title: 'Color Laser Print & Xerox', rate: '₹10 / page', desc: 'Crisp vibrant output for project reports, certificates, and ID cards.', icon: <Printer size={22} color="#059669" /> },
          { title: 'Competitive Exam Filling', rate: '₹99 / form', desc: 'SSC, UPSC, Railway, Bank PO, admit card download & photo resizing.', icon: <FileText size={22} color="#D97706" /> },
          { title: 'Lamination & Binding', rate: '₹25 / doc', desc: 'Glossy thermal lamination and plastic spiral comb binding for booklets.', icon: <CheckCircle2 size={22} color="#7C3AED" /> },
        ].map((item, idx) => (
          <div key={idx} className="glass-3d-card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {item.icon}
              </div>
              <span className="badge badge-gold">{item.rate}</span>
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#061A36', marginBottom: '0.35rem' }}>{item.title}</h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', lineHeight: 1.45 }}>{item.desc}</p>
          </div>
        ))}
      </div>

      {/* LIVE WORKSTATION MATRIX & PRINT POS SECTION (LOGIN-PROTECTED) */}
      {!isAuthenticated ? (
        <div className="glass-3d-shell" style={{ padding: '2.25rem', color: '#FFFFFF', marginBottom: '2.5rem', textAlign: 'center' }}>
          <div style={{ width: '58px', height: '58px', borderRadius: '16px', background: 'rgba(243, 212, 119, 0.18)', border: '1.5px solid #F3D477', color: '#F3D477', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
            <Lock size={28} />
          </div>
          <span className="badge-gold" style={{ marginBottom: '0.6rem' }}>
            🔐 AUTHENTICATED ACCESS ONLY • CYBER CAFÉ SECURITY SHIELD
          </span>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.5rem' }}>
            {language === 'hi'
              ? 'लाइव PC वर्कस्टेशन व काउंटर प्रिंट POS केवल लॉगिन के बाद दिखेंगे'
              : 'Live PC Workstations & Counter Print POS Locked Until Login'}
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#CBD5E1', maxWidth: '640px', margin: '0 auto 1.35rem', lineHeight: 1.6 }}>
            {language === 'hi'
              ? 'ग्राहक सुरक्षा व सिस्टम आइसोलेशन के लिए PC टर्मिनल स्टेटस, LAN IP, सेशन टाइमर व काउंटर बिलिंग केवल वेरिफाइड लॉगिन के बाद ही अनलॉक होते हैं।'
              : 'For customer privacy and terminal isolation, live PC workstation occupancy, LAN IPs, active customer sessions, and POS billing controls are strictly hidden until you sign in.'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setRequestedAuthPanel('cafe_operator');
                setIsAuthModalOpen(true);
              }}
              className="glass-3d-btn-gold"
            >
              <Lock size={16} />
              <span>{language === 'hi' ? 'साइबर कैफ़े / कस्टमर लॉगिन करें' : 'Sign In to Unlock PC Terminals & POS'}</span>
            </button>
            <Link to="/qr-print?mode=customer" className="glass-3d-btn-primary">
              <QrCode size={16} />
              <span>{language === 'hi' ? 'QR से सेल्फ-प्रिंट करें (पेमेंट के बाद)' : 'Self-Service QR Print (Pay & Print)'}</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
      {/* LIVE WORKSTATION MATRIX SECTION */}
      <div className="glass-3d-card" style={{
        padding: 'clamp(1.25rem, 2.5vw, 2rem)',
        marginBottom: '3rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#061A36' }}>
                Live Workstation Terminal Grid
              </h2>
              <span className="badge badge-green">Real-Time Seat Map</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.2rem' }}>
              Select an available station to start a timed session or view active occupant tasks.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', fontWeight: 600, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10B981' }} />
              <span>Available ({workstations.filter(w => w.status === 'available').length})</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#EF4444' }} />
              <span>Occupied ({workstations.filter(w => w.status === 'in-use').length})</span>
            </div>
          </div>
        </div>

        {/* Grid of Terminals */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '1.25rem',
        }}>
          {workstations.map(pc => {
            const isAvail = pc.status === 'available';
            const isInUse = pc.status === 'in-use';

            return (
              <div
                key={pc.id}
                style={{
                  borderRadius: '16px',
                  padding: '1.25rem',
                  border: isAvail ? '1.5px solid #10B981' : isInUse ? '1.5px solid #EF4444' : '1px solid #CBD5E1',
                  background: isAvail ? '#F0FDF4' : isInUse ? '#FEF2F2' : '#F8FAFC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Monitor size={18} color={isAvail ? '#059669' : '#DC2626'} />
                      <span style={{ fontWeight: 800, fontSize: '1rem', color: '#061A36' }}>{pc.id}</span>
                    </div>
                    <span className={`badge ${isAvail ? 'badge-green' : isInUse ? 'badge-red' : 'badge-gray'}`}>
                      {pc.status.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    IP: {pc.ip} • Standard HD Terminal
                  </div>

                  {isInUse && pc.currentSession && (
                    <div style={{
                      marginTop: '0.75rem',
                      padding: '0.65rem',
                      background: '#FFFFFF',
                      borderRadius: '10px',
                      border: '1px solid #FECDD3',
                      fontSize: '0.78rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                    }}>
                      <div style={{ fontWeight: 700, color: '#061A36' }}>{pc.currentSession.customerName}</div>
                      <div style={{ color: '#475569' }}>Task: {pc.currentSession.activeTask}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#DC2626', fontWeight: 600 }}>
                        <span>Elapsed: {pc.currentSession.elapsedMinutes} mins</span>
                        <span>₹{pc.currentSession.hourlyRate}/hr</span>
                      </div>
                    </div>
                  )}
                </div>

                {isAvail ? (
                  <button
                    onClick={() => setSelectedPc(pc.id)}
                    className="btn-primary btn-sm"
                    style={{ width: '100%', gap: '0.35rem' }}
                  >
                    <Play size={14} />
                    <span>Start Session</span>
                  </button>
                ) : isInUse ? (
                  <button
                    onClick={() => handleStopAndBill(pc.id, pc.currentSession?.customerName)}
                    style={{
                      width: '100%',
                      padding: '0.45rem',
                      borderRadius: '8px',
                      background: '#EF4444',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Square size={14} />
                    <span>Stop & Bill Session</span>
                  </button>
                ) : (
                  <div style={{ fontSize: '0.75rem', color: '#64748B', textAlign: 'center' }}>
                    Under Maintenance
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* QUICK PRINT & SCAN QUEUE COUNTER */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 0.8fr',
        gap: '2rem',
      }} className="hero-grid">
        {/* Left: Print Dispatch Form */}
        <div className="glass-3d-card" style={{
          padding: 'clamp(1.25rem, 2.5vw, 2rem)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Printer size={22} color="#075ACB" />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#061A36' }}>
              Instant Print / Scan / Xerox Dispatch Counter
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Job Type</label>
              <select
                className="form-select"
                value={printType}
                onChange={(e) => setPrintType(e.target.value as any)}
              >
                <option value="Color Print">Color Print (₹10/page)</option>
                <option value="B/W Print">Black & White Print (₹3/page)</option>
                <option value="Scan">Color Document Scan (₹5/page)</option>
                <option value="Lamination">A4 Glossy Lamination (₹25/doc)</option>
                <option value="Spiral Binding">Spiral Binding (₹40/booklet)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Customer Name</label>
              <input
                type="text"
                className="form-input"
                value={orderCustomerName}
                onChange={(e) => setOrderCustomerName(e.target.value)}
                placeholder="e.g. Saurabh Kumar"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">Total Pages / Sheets</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={pageCount}
                onChange={(e) => setPageCount(Math.max(1, Number(e.target.value)))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Number of Copies</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={copyCount}
                onChange={(e) => setCopyCount(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          <div style={{
            background: '#F8FAFC',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}>
            <div>
              <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Total Counter Charge:</span>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#061A36' }}>
                ₹{calculatedPrintCost}
              </div>
            </div>
            <button
              onClick={handleQueuePrint}
              disabled={!orderCustomerName}
              className="btn-gold"
              style={{ fontWeight: 800 }}
            >
              <Printer size={16} />
              <span>Queue Job</span>
            </button>
          </div>
        </div>

        {/* Right: Active Print Queue */}
        <div className="glass-3d-card" style={{
          padding: 'clamp(1.25rem, 2.5vw, 2rem)',
        }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#061A36', marginBottom: '1rem' }}>
            Active Print & Scan Queue
          </h3>

          {lastCafeReceipt && (
            <div style={{
              background: '#F0FDF4',
              border: '1px solid #86EFAC',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}>
              <div style={{ fontSize: '0.78rem' }}>
                <div style={{ fontWeight: 800, color: '#059669' }}>
                  POS BILL GENERATED • {lastCafeReceipt.ref}
                </div>
                <div style={{ color: '#061A36' }}>
                  {lastCafeReceipt.customerName} — ₹{lastCafeReceipt.amount} (Ledger Synced)
                </div>
              </div>
              <button
                onClick={() => handleDownloadCafeBill(lastCafeReceipt)}
                className="btn-gold btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700 }}
              >
                <Download size={13} />
                <span>Bill</span>
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {printJobs.slice(0, 5).map(job => (
              <div
                key={job.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: '12px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#061A36' }}>
                    {job.customerName}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {job.type} • {job.pages} pgs x {job.copies} cp • {job.timestamp}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: '#075ACB' }}>₹{job.totalCost}</div>
                  <span className="badge badge-green" style={{ fontSize: '0.68rem' }}>{job.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
        </>
      )}

      {/* Authorized Exam & Competitive Recruitment Official Portals */}
      <div style={{
        marginTop: '2.5rem',
        background: '#F8FAFC',
        borderRadius: '18px',
        padding: '1.5rem 2rem',
        border: '1px solid #E2E8F0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#075ACB', textTransform: 'uppercase' }}>
            AUTHORIZED EXAMINATION & SCHOLARSHIP PORTALS (ZERO-BYPASS HANDOFF)
          </div>
          <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '0.2rem' }}>
            Direct compliant links for candidate exam form filing, admit cards, and central scholarship verification.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {[
            { label: 'SSC Official Portal', url: 'https://ssc.gov.in/' },
            { label: 'UPSC Online', url: 'https://upsconline.nic.in/' },
            { label: 'NTA Exams Desk', url: 'https://exams.nta.ac.in/' },
            { label: 'National Scholarship (NSP)', url: 'https://scholarships.gov.in/' },
          ].map(p => (
            <a
              key={p.label}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', textDecoration: 'none' }}
            >
              <span>{p.label}</span>
              <ExternalLink size={13} />
            </a>
          ))}
        </div>
      </div>

      {/* Start Session Modal */}
      {selectedPc && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(10, 25, 47, 0.7)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '440px',
            padding: '1.75rem',
            boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
          }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#061A36', marginBottom: '0.5rem' }}>
              Start Session on {selectedPc}
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '1.25rem' }}>
              Standard Billing: ₹40/hour with minute-level precision billing.
            </p>

            <div className="form-group">
              <label className="form-label">Customer Name *</label>
              <input
                type="text"
                className="form-input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Manoj Kumar"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="text"
                className="form-input"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98350 XXXXX"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Active Purpose / Task</label>
              <select
                className="form-select"
                value={activeTask}
                onChange={(e) => setActiveTask(e.target.value)}
              >
                <option value="Online Exam Form Submission">Online Exam Form Submission</option>
                <option value="Resume & Document Typing">Resume & Document Typing</option>
                <option value="Video Interview & Online Class">Video Interview & Online Class</option>
                <option value="High-Res Document Scanning">High-Res Document Scanning</option>
                <option value="General High-Speed Internet Access">General High-Speed Internet Access</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
              <button
                onClick={() => setSelectedPc(null)}
                className="btn-secondary"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                onClick={handleStartSession}
                disabled={!customerName}
                className="btn-primary"
                style={{ flex: 2 }}
              >
                Start Timer & Login PC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

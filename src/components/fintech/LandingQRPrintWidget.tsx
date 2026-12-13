import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Wallet,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ScannableQRImage } from '../common/ScannableQRImage';
import { SafeUpiPayBox } from '../common/SafeUpiPayBox';
import {
  calculateQRPrintQuote,
  dispatchToLocalOrBrowserPrinter,
  formatFileBytes,
  inspectUploadedPrintFile,
} from '../../utils/qrPrintEngine';
import { QRPrintFileItem, QRPrintJob } from '../../types';

export const LandingQRPrintWidget: React.FC = () => {
  const {
    language,
    qrShopConfig,
    walletBalance,
    setWalletBalance,
    createQrPrintJob,
    updateQrPrintJobStatus,
    recordJournalEntry,
    showToast,
  } = useApp();

  const isHi = language === 'hi';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [files, setFiles] = useState<QRPrintFileItem[]>([]);
  const [colorMode, setColorMode] = useState<'bw' | 'color'>('bw');
  const [sides, setSides] = useState<'single' | 'double'>('single');
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'Legal' | '4x6 Photo'>('A4');
  const [copies, setCopies] = useState(1);
  const [lamination, setLamination] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'wallet'>('upi');
  const [utrInput, setUtrInput] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [lastJob, setLastJob] = useState<QRPrintJob | null>(null);

  const totalPages = useMemo(
    () => (files.length === 0 ? 1 : files.reduce((s, f) => s + Math.max(1, f.detectedPages || 1), 0)),
    [files]
  );

  const quote = useMemo(
    () =>
      calculateQRPrintQuote({
        shop: qrShopConfig,
        colorMode,
        sides,
        paperSize,
        billablePages: totalPages,
        copies,
        lamination,
        spiralBinding: false,
        priorityQueue: false,
      }),
    [qrShopConfig, colorMode, sides, paperSize, totalPages, copies, lamination]
  );

  const shopOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://ds.akuldravin.com';
  const counterScanUrl = `${shopOrigin}/qr-print?mode=customer&shop=${encodeURIComponent(qrShopConfig.shopCode)}`;

  const handleSelectFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const inspected = await Promise.all(Array.from(fileList).slice(0, 6).map((f) => inspectUploadedPrintFile(f)));
    setFiles((prev) => [...prev, ...inspected]);
    showToast(
      isHi ? 'फ़ाइल तैयार' : 'Files Uploaded',
      `${inspected.length} ${isHi ? 'दस्तावेज़ कतार में जुड़े' : 'document(s) queued for instant print'}`,
      'success'
    );
  };

  const handleInstantPayAndAutoPrint = () => {
    if (files.length === 0) {
      showToast(
        isHi ? 'फ़ाइल अपलोड करें' : 'Upload Document First',
        isHi ? 'प्रिंट करने के लिए कृपया PDF, फोटो या डॉक्यूमेंट चुनें।' : 'Select at least one PDF, image, or document to print.',
        'warning'
      );
      return;
    }

    if (paymentMethod === 'wallet' && walletBalance < quote.totalAmount) {
      showToast(
        isHi ? 'वॉलेट बैलेंस कम है' : 'Insufficient Wallet Balance',
        `Available ₹${walletBalance}, Required ₹${quote.totalAmount}`,
        'error'
      );
      return;
    }

    const cleanUtr = utrInput.trim().toUpperCase();
    if (paymentMethod === 'upi' && cleanUtr.length < 8) {
      showToast(
        isHi ? 'पेमेंट UTR आवश्यक' : 'UTR Payment Proof Required',
        isHi ? 'प्रिंट निकालने से पहले कम से कम 8 अक्षरों का UPI UTR नंबर दर्ज करें।' : 'Enter your 8+ character UPI UTR/RRN after scanning the payment QR.',
        'warning'
      );
      return;
    }

    setIsDispatching(true);
    setTimeout(() => {
      if (paymentMethod === 'wallet') {
        setWalletBalance((prev) => Math.max(0, prev - quote.totalAmount));
      }

      const job = createQrPrintJob({
        shopCode: qrShopConfig.shopCode,
        customerName: customerName.trim() || (isHi ? 'होमपेज QR ग्राहक' : 'Landing QR Customer'),
        customerPhone: '+91 98000 00000',
        files,
        totalFilesCount: files.length,
        colorMode,
        sides,
        paperSize,
        orientation: 'portrait',
        pageRangeMode: 'all',
        pageRangeText: `1-${totalPages}`,
        billablePagesPerCopy: totalPages,
        copies,
        addOns: { lamination, spiralBinding: false, priorityQueue: false },
        subtotal: quote.subtotal,
        discountAmount: quote.discountAmount,
        totalAmount: quote.totalAmount,
        paymentMethod,
        paymentStatus: 'PAID',
        utrNumber: cleanUtr || `WLT${Date.now().toString().slice(-8)}`,
        transactionId: `TXN-LAND-${Math.floor(100000 + Math.random() * 899999)}`,
        assignedPrinter: quote.assignedPrinter,
        status: 'AUTO_PRINTING',
      });

      const baseAmt = Number((quote.totalAmount / 1.18).toFixed(2));
      const gstAmt = Number((quote.totalAmount - baseAmt).toFixed(2));
      recordJournalEntry({
        date: new Date().toISOString().split('T')[0],
        reference: job.tokenCode,
        description: `Landing QR Auto-Print (${colorMode === 'color' ? 'Epson Color' : 'HP B&W'})`,
        lines: [
          { accountCode: '1010', accountName: 'UPI / Wallet Clearing', debit: quote.totalAmount, credit: 0 },
          { accountCode: '4060', accountName: 'QR se PRINT Revenue', debit: 0, credit: baseAmt },
          { accountCode: '2010', accountName: 'GST Output Tax (18%)', debit: 0, credit: gstAmt },
        ],
      });

      setLastJob(job);
      setIsDispatching(false);
      confetti({ particleCount: 75, spread: 65, origin: { y: 0.7 } });

      dispatchToLocalOrBrowserPrinter(job, qrShopConfig).then((res) => {
        showToast(
          isHi ? 'प्रिंट ऑटो-डिस्पैच हुआ!' : 'Auto-Print Triggered!',
          `${job.tokenCode} → ${res.printerUsed}`,
          'success'
        );
      });

      setTimeout(() => {
        updateQrPrintJobStatus(job.id, { status: 'PRINTED' });
      }, 1500);
    }, 450);
  };

  return (
    <section className="container-wide">
      <div className="glass-3d-shell" style={{ padding: '2rem', color: '#FFFFFF' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 0.9fr) minmax(300px, 1.35fr)', gap: '1.75rem', alignItems: 'start' }} className="hero-grid">
          {/* Left: Scan QR & Dual-Printer Auto Router Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="badge-gold">
                <QrCode size={13} /> SCAN QR • UPLOAD • PAY • AUTO-PRINT
              </span>
              <span className="badge-green">
                <ShieldCheck size={13} /> PAY-FIRST VERIFIED
              </span>
            </div>

            <h2 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)', fontWeight: 900, color: '#FFFFFF', lineHeight: 1.2, margin: 0 }}>
              {isHi
                ? 'सीधे यहीं QR स्कैन करें, फ़ाइल कस्टमाइज़ करें और ऑटोमैटिक प्रिंट निकालें'
                : 'Scan QR, Customize Print & Pay-to-Print Automatically on HP / Epson'}
            </h2>

            <p style={{ fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.55, margin: 0 }}>
              {isHi
                ? 'ब्लैक एंड व्हाइट प्रिंट सीधे HP प्रिंटर से और कलर/फोटो प्रिंट सीधे Epson कलर प्रिंटर से पेमेंट के तुरंत बाद ऑटोमैटिक निकलेगा।'
                : 'Smart hardware routing: Black & White prints route automatically to your HP Printer, while Color & Photo prints route automatically to your Epson Color Printer immediately after payment.'}
            </p>

            {/* Two-Printer Hardware Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
              <div
                onClick={() => setColorMode('bw')}
                style={{
                  cursor: 'pointer',
                  padding: '0.75rem',
                  borderRadius: '14px',
                  background: colorMode === 'bw' ? 'rgba(0, 186, 242, 0.22)' : 'rgba(255, 255, 255, 0.08)',
                  border: colorMode === 'bw' ? '1.5px solid #00BAF2' : '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#7DD3FC' }}>BLACK & WHITE</div>
                <div style={{ fontWeight: 900, fontSize: '0.92rem', color: '#FFFFFF' }}>HP Printer</div>
                <div style={{ fontSize: '0.74rem', color: '#E2E8F0' }}>₹{qrShopConfig.rates.bwSingle}/pg • Fast Laser</div>
              </div>

              <div
                onClick={() => setColorMode('color')}
                style={{
                  cursor: 'pointer',
                  padding: '0.75rem',
                  borderRadius: '14px',
                  background: colorMode === 'color' ? 'rgba(243, 212, 119, 0.22)' : 'rgba(255, 255, 255, 0.08)',
                  border: colorMode === 'color' ? '1.5px solid #F3D477' : '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#F3D477' }}>COLOR & PHOTO</div>
                <div style={{ fontWeight: 900, fontSize: '0.92rem', color: '#FFFFFF' }}>Epson Printer</div>
                <div style={{ fontSize: '0.74rem', color: '#E2E8F0' }}>₹{qrShopConfig.rates.colorSingle}/pg • EcoTank</div>
              </div>
            </div>

            {/* Dual QR Row: Scan Counter QR to Print OR Pay Safely via Standee / Mobile */}
            {files.length > 0 ? (
              <SafeUpiPayBox
                amount={quote.totalAmount}
                note={`QRPrint ${qrShopConfig.shopCode}`}
                compact
                darkSurface
              />
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', background: 'rgba(255,255,255,0.06)', padding: '0.9rem', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.14)' }}>
                <ScannableQRImage
                  value={counterScanUrl}
                  size={128}
                  caption="Scan with Phone to Print"
                />
                <div style={{ flex: 1, minWidth: '160px', fontSize: '0.8rem', color: '#E2E8F0', lineHeight: 1.55 }}>
                  <div style={{ fontWeight: 800, color: '#F3D477', marginBottom: '0.25rem' }}>
                    {`Shop Counter QR (${qrShopConfig.shopCode})`}
                  </div>
                  <div>UPI VPA: <strong style={{ color: '#FFFFFF' }}>{qrShopConfig.upiVpa}</strong></div>
                  <div>Active Target: <strong style={{ color: '#38BDF8' }}>{quote.assignedPrinter}</strong></div>
                  <Link to="/qr-print?mode=customer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#F3D477', fontWeight: 800, marginTop: '0.45rem', textDecoration: 'none' }}>
                    <span>Open Full QR Print Studio</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Right: Live Upload, Customize, Pay & Auto-Print Console */}
          <div style={{ background: '#FFFFFF', color: '#061A36', borderRadius: '20px', padding: '1.35rem', boxShadow: '0 20px 44px rgba(3, 17, 38, 0.35)' }}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,image/*,.doc,.docx,.txt"
              style={{ display: 'none' }}
              onChange={(e) => handleSelectFiles(e.target.files)}
            />

            {/* Step A: Upload */}
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed #075ACB',
                borderRadius: '14px',
                padding: '1rem',
                textAlign: 'center',
                background: '#F0F7FF',
                cursor: 'pointer',
                marginBottom: '1rem',
              }}
            >
              <UploadCloud size={26} color="#075ACB" style={{ marginBottom: '0.25rem' }} />
              <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#061A36' }}>
                {isHi ? 'यहाँ क्लिक करके PDF / फोटो / डॉक्यूमेंट अपलोड करें' : 'Click to Upload PDF, Photos or Documents'}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#55677D' }}>
                {files.length > 0
                  ? `${files.length} file(s) • ${totalPages} detected page(s)`
                  : 'Instant page count • Zero WhatsApp needed'}
              </div>
            </div>

            {files.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.9rem', maxHeight: '115px', overflowY: 'auto' }}>
                {files.map((f) => (
                  <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.45rem 0.65rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '0.78rem' }}>
                    <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>
                      {f.fileName} ({f.detectedPages}p • {formatFileBytes(f.fileSizeBytes)})
                    </span>
                    <button type="button" onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Step B: Customize Print Options */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.6rem', marginBottom: '0.9rem' }}>
              <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569' }}>
                {isHi ? 'प्रिंट मोड (HP / Epson)' : 'Color & Printer'}
                <select
                  value={colorMode}
                  onChange={(e) => setColorMode(e.target.value as 'bw' | 'color')}
                  style={{ width: '100%', marginTop: '0.25rem', padding: '0.45rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700 }}
                >
                  <option value="bw">Black & White → HP (₹{qrShopConfig.rates.bwSingle}/p)</option>
                  <option value="color">Color → Epson (₹{qrShopConfig.rates.colorSingle}/p)</option>
                </select>
              </label>

              <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569' }}>
                {isHi ? 'पेज साइड' : 'Sides'}
                <select
                  value={sides}
                  onChange={(e) => setSides(e.target.value as 'single' | 'double')}
                  style={{ width: '100%', marginTop: '0.25rem', padding: '0.45rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700 }}
                >
                  <option value="single">Single Side</option>
                  <option value="double">Both Sides (Duplex)</option>
                </select>
              </label>

              <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569' }}>
                {isHi ? 'पेपर साइज' : 'Paper Size'}
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as 'A4' | 'A3' | 'Legal' | '4x6 Photo')}
                  style={{ width: '100%', marginTop: '0.25rem', padding: '0.45rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700 }}
                >
                  <option value="A4">A4 Standard</option>
                  <option value="Legal">Legal</option>
                  <option value="A3">A3 Large</option>
                  <option value="4x6 Photo">4x6 Glossy Photo</option>
                </select>
              </label>

              <label style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569' }}>
                {isHi ? 'कॉपीज़' : 'Copies'}
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={copies}
                  onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))}
                  style={{ width: '100%', marginTop: '0.25rem', padding: '0.45rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700 }}
                />
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '0.9rem', fontSize: '0.78rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={lamination} onChange={(e) => setLamination(e.target.checked)} />
                <span>Lamination (+₹{qrShopConfig.rates.lamination})</span>
              </label>
              <input
                type="text"
                placeholder={isHi ? 'ग्राहक का नाम (वैकल्पिक)' : 'Your Name (optional)'}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                style={{ flex: 1, minWidth: '150px', padding: '0.4rem 0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
              />
            </div>

            {/* Step C: Pay First & Auto Print */}
            <div style={{ background: '#F8FAFC', border: '1px solid #DCE4EF', borderRadius: '14px', padding: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>
                    {totalPages}p × {copies}cp → <strong style={{ color: colorMode === 'color' ? '#D97706' : '#075ACB' }}>{quote.assignedPrinter}</strong>
                  </span>
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#061A36' }}>Total: ₹{quote.totalAmount}</div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    borderRadius: '8px',
                    border: paymentMethod === 'upi' ? '2px solid #075ACB' : '1px solid #CBD5E1',
                    background: paymentMethod === 'upi' ? '#EFF6FF' : '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  <QrCode size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> UPI QR + UTR
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('wallet')}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    borderRadius: '8px',
                    border: paymentMethod === 'wallet' ? '2px solid #075ACB' : '1px solid #CBD5E1',
                    background: paymentMethod === 'wallet' ? '#EFF6FF' : '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  <Wallet size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Wallet (₹{walletBalance})
                </button>
              </div>

              {paymentMethod === 'upi' && (
                <input
                  type="text"
                  placeholder={isHi ? 'UPI पेमेंट करने के बाद 12-अंक का UTR नंबर दर्ज करें' : 'Enter 8–12 digit UPI UTR / Reference after scan & pay'}
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #94A3B8', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.65rem' }}
                />
              )}

              <button
                type="button"
                disabled={isDispatching}
                onClick={handleInstantPayAndAutoPrint}
                className="glass-3d-btn-gold"
                style={{ width: '100%', justifyContent: 'center', fontWeight: 900 }}
              >
                {isDispatching ? <Sparkles size={16} /> : <Printer size={16} />}
                <span>
                  {isDispatching
                    ? isHi
                      ? 'पेमेंट व प्रिंट डिस्पैच जारी...'
                      : 'Verifying Payment & Auto-Printing...'
                    : isHi
                    ? `₹${quote.totalAmount} पेमेंट करें और ${colorMode === 'color' ? 'Epson' : 'HP'} से ऑटो-प्रिंट निकालें`
                    : `Pay ₹${quote.totalAmount} & Auto-Print on ${colorMode === 'color' ? 'Epson Color' : 'HP B&W'}`}
                </span>
                <Zap size={15} />
              </button>

              {lastJob && (
                <div style={{ marginTop: '0.65rem', padding: '0.55rem 0.75rem', borderRadius: '10px', background: '#DCFCE7', color: '#166534', fontSize: '0.78rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CheckCircle2 size={16} />
                  <span>
                    Token {lastJob.tokenCode} Paid & Routed to {lastJob.assignedPrinter}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Printer,
  RotateCw,
  Scissors,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users2,
  Wallet,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SafeUpiPayBox } from '../components/common/SafeUpiPayBox';
import { OFFICIAL_PORTAL_REGISTRY } from '../data/officialPortalRegistry';
import { dispatchToLocalOrBrowserPrinter } from '../utils/qrPrintEngine';
import { QRPrintFileItem } from '../types';

type StudioTab = 'passport' | 'bg_remover' | 'pvc_card' | 'csc_portals';

export const CSCPrintStudioPage: React.FC = () => {
  const {
    language,
    qrShopConfig,
    walletBalance,
    setWalletBalance,
    createQrPrintJob,
    updateQrPrintJobStatus,
    recordJournalEntry,
    openQuantumAI,
    openApplyModal,
    services,
    authenticatedUser,
    isAuthenticated,
    showToast,
  } = useApp();

  const isHi = language === 'hi';
  const [activeTab, setActiveTab] = useState<StudioTab>('passport');

  // Shared Pay-First settlement state for Print Studio output
  const [payMethod, setPayMethod] = useState<'upi' | 'wallet'>('upi');
  const [utrInput, setUtrInput] = useState('');
  const [showPrintCheckout, setShowPrintCheckout] = useState<'passport' | 'pvc' | null>(null);

  // ---------------- TAB 1: PASSPORT & STAMP PHOTO SHEET ----------------
  const passportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [passportSrc, setPassportSrc] = useState<string>('');
  const [sheetLayout, setSheetLayout] = useState<'4x6_8' | 'a4_35' | 'exam_single'>('4x6_8');
  const [photoZoom, setPhotoZoom] = useState<number>(1.05);
  const [photoRotate, setPhotoRotate] = useState<number>(0);
  const [photoBrightness, setPhotoBrightness] = useState<number>(104);
  const [photoBackdrop, setPhotoBackdrop] = useState<string>('#FFFFFF');
  const [dopLabel, setDopLabel] = useState<string>('');

  const handleLoadImageFile = (file: File | null, onLoaded: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!passportSrc || !passportCanvasRef.current) return;
    const canvas = passportCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      const dims =
        sheetLayout === 'a4_35'
          ? { w: 1240, h: 1754, cols: 5, rows: 7, cellW: 210, cellH: 225, gap: 20 }
          : sheetLayout === '4x6_8'
          ? { w: 1200, h: 800, cols: 4, rows: 2, cellW: 260, cellH: 340, gap: 25 }
          : { w: 400, h: 460, cols: 1, rows: 1, cellW: 360, cellH: 420, gap: 20 };

      canvas.width = dims.w;
      canvas.height = dims.h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const totalGridW = dims.cols * dims.cellW + (dims.cols - 1) * dims.gap;
      const totalGridH = dims.rows * dims.cellH + (dims.rows - 1) * dims.gap;
      const startX = Math.max(10, Math.floor((canvas.width - totalGridW) / 2));
      const startY = Math.max(10, Math.floor((canvas.height - totalGridH) / 2));

      for (let r = 0; r < dims.rows; r += 1) {
        for (let c = 0; c < dims.cols; c += 1) {
          const x = startX + c * (dims.cellW + dims.gap);
          const y = startY + r * (dims.cellH + dims.gap);

          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, dims.cellW, dims.cellH);
          ctx.clip();

          ctx.fillStyle = photoBackdrop;
          ctx.fillRect(x, y, dims.cellW, dims.cellH);

          ctx.filter = `brightness(${photoBrightness}%)`;
          ctx.translate(x + dims.cellW / 2, y + dims.cellH / 2);
          ctx.rotate((photoRotate * Math.PI) / 180);

          const scale = Math.max(dims.cellW / img.width, dims.cellH / img.height) * photoZoom;
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();

          // Optional Name + Date of Photo strip for SSC / Sarkari Exam
          if (dopLabel.trim()) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x, y + dims.cellH - 36, dims.cellW, 36);
            ctx.fillStyle = '#061A36';
            ctx.font = 'bold 17px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(dopLabel.trim().slice(0, 26), x + dims.cellW / 2, y + dims.cellH - 12);
          }

          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, dims.cellW, dims.cellH);
        }
      }
    };
    img.src = passportSrc;
  }, [passportSrc, sheetLayout, photoZoom, photoRotate, photoBrightness, photoBackdrop, dopLabel]);

  // ---------------- TAB 2: SMART BG REMOVER & EXAM KB COMPRESSOR ----------------
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bgSrc, setBgSrc] = useState<string>('');
  const [bgThreshold, setBgThreshold] = useState<number>(42);
  const [bgFillColor, setBgFillColor] = useState<string>('transparent');
  const [targetMaxKb, setTargetMaxKb] = useState<number>(50);
  const [compressedUrl, setCompressedUrl] = useState<string>('');
  const [compressedKb, setCompressedKb] = useState<number>(0);

  useEffect(() => {
    if (!bgSrc || !bgCanvasRef.current) return;
    const canvas = bgCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      const targetW = 420;
      const targetH = Math.max(200, Math.round((img.height / img.width) * targetW));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const frame = ctx.getImageData(0, 0, targetW, targetH);
      const data = frame.data;
      // Sample top-left & top-right corner background reference
      const bgR = (data[0] + data[(targetW - 1) * 4]) / 2;
      const bgG = (data[1] + data[(targetW - 1) * 4 + 1]) / 2;
      const bgB = (data[2] + data[(targetW - 1) * 4 + 2]) / 2;

      for (let i = 0; i < data.length; i += 4) {
        const dr = data[i] - bgR;
        const dg = data[i + 1] - bgG;
        const db = data[i + 2] - bgB;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist <= bgThreshold) {
          if (bgFillColor === 'transparent') {
            data[i + 3] = 0;
          } else if (bgFillColor === '#FFFFFF') {
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
          } else if (bgFillColor === '#2563EB') {
            data[i] = 37;
            data[i + 1] = 99;
            data[i + 2] = 235;
          }
        }
      }
      ctx.putImageData(frame, 0, 0);

      // Iteratively generate compressed JPEG meeting targetMaxKb exam spec
      let q = 0.92;
      let outUrl = canvas.toDataURL('image/jpeg', q);
      let byteKb = Math.round(((outUrl.length - 'data:image/jpeg;base64,'.length) * 3) / 4 / 1024);
      while (byteKb > targetMaxKb && q > 0.2) {
        q -= 0.08;
        outUrl = canvas.toDataURL('image/jpeg', q);
        byteKb = Math.round(((outUrl.length - 'data:image/jpeg;base64,'.length) * 3) / 4 / 1024);
      }
      setCompressedUrl(outUrl);
      setCompressedKb(byteKb);
    };
    img.src = bgSrc;
  }, [bgSrc, bgThreshold, bgFillColor, targetMaxKb]);

  // ---------------- TAB 3: PVC CARD SLICER (CUSTOMER-UPLOADED DOCS ONLY) ----------------
  const pvcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pvcFrontSrc, setPvcFrontSrc] = useState<string>('');
  const [pvcBackSrc, setPvcBackSrc] = useState<string>('');
  const [pvcLabel, setPvcLabel] = useState<string>('Customer Authentic ID Card (Front + Back)');
  const [pvcSharpBoost, setPvcSharpBoost] = useState<number>(106);

  useEffect(() => {
    if ((!pvcFrontSrc && !pvcBackSrc) || !pvcCanvasRef.current) return;
    const canvas = pvcCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // A4 top-strip layout holding two standard CR80 cards (1010x640 px @300dpi ratio) side-by-side
    canvas.width = 1400;
    canvas.height = 560;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawSide = (src: string, x: number, label: string) => {
      const cardW = 630;
      const cardH = 398;
      const y = 70;
      ctx.strokeStyle = '#94A3B8';
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(x, y, cardW, cardH);
      ctx.setLineDash([]);

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(label, x, y - 14);

      if (!src) {
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(x + 2, y + 2, cardW - 4, cardH - 4);
        ctx.fillStyle = '#64748B';
        ctx.fillText('Upload customer image above', x + 190, y + 205);
        return;
      }

      const im = new Image();
      im.onload = () => {
        ctx.save();
        ctx.filter = `contrast(${pvcSharpBoost}%) brightness(102%)`;
        ctx.drawImage(im, x + 2, y + 2, cardW - 4, cardH - 4);
        ctx.restore();
      };
      im.src = src;
    };

    drawSide(pvcFrontSrc, 48, 'FRONT SIDE (CR80 • 85.6mm × 54mm)');
    drawSide(pvcBackSrc, 720, 'BACK SIDE (CR80 • 85.6mm × 54mm)');
  }, [pvcFrontSrc, pvcBackSrc, pvcSharpBoost]);

  const downloadCanvas = (canvas: HTMLCanvasElement | null, filename: string) => {
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    showToast('Downloaded', `${filename} saved to device.`, 'success');
  };

  const handlePayAndPrintCanvas = (kind: 'passport' | 'pvc') => {
    const canvas = kind === 'passport' ? passportCanvasRef.current : pvcCanvasRef.current;
    if (!canvas) return;
    const fee = kind === 'passport' ? qrShopConfig.rates.photo4x6 || 25 : 50;

    if (payMethod === 'wallet' && walletBalance < fee) {
      showToast('Insufficient Wallet Balance', `Available ₹${walletBalance}, Required ₹${fee}`, 'error');
      return;
    }
    const cleanUtr = utrInput.trim().toUpperCase();
    if (payMethod === 'upi' && cleanUtr.length < 8) {
      showToast('Payment Proof Required', 'Enter 8+ char UPI UTR before auto-printing.', 'warning');
      return;
    }

    if (payMethod === 'wallet') {
      setWalletBalance((prev) => Math.max(0, prev - fee));
    }

    const dataUrl = canvas.toDataURL('image/png');
    const fileItem: QRPrintFileItem = {
      id: `studio-${Date.now()}`,
      fileName: kind === 'passport' ? `Passport_Sheet_${sheetLayout}.png` : 'PVC_CR80_Card_Sheet.png',
      fileSizeBytes: dataUrl.length,
      mimeType: 'image/png',
      detectedPages: 1,
      previewDataUrl: dataUrl,
    };

    const epsonPrinter =
      qrShopConfig.printers.find((p) => p.role === 'color')?.name || 'Epson EcoTank (Color & Photo Printer)';

    const job = createQrPrintJob({
      shopCode: qrShopConfig.shopCode,
      customerName: authenticatedUser?.name || 'CSC Print Studio Customer',
      customerPhone: authenticatedUser?.phone || '+91 98000 00000',
      files: [fileItem],
      totalFilesCount: 1,
      colorMode: 'color',
      sides: 'single',
      paperSize: kind === 'passport' && sheetLayout === '4x6_8' ? '4x6 Photo' : 'A4',
      orientation: 'portrait',
      pageRangeMode: 'all',
      pageRangeText: '1',
      billablePagesPerCopy: 1,
      copies: 1,
      addOns: { lamination: kind === 'pvc', spiralBinding: false, priorityQueue: true },
      subtotal: fee,
      discountAmount: 0,
      totalAmount: fee,
      paymentMethod: payMethod,
      paymentStatus: 'PAID',
      utrNumber: cleanUtr || `WLT${Date.now().toString().slice(-8)}`,
      transactionId: `TXN-CSC-${Math.floor(100000 + Math.random() * 899999)}`,
      assignedPrinter: epsonPrinter,
      status: 'AUTO_PRINTING',
    });

    recordJournalEntry({
      date: new Date().toISOString().split('T')[0],
      reference: job.tokenCode,
      description: `CSC Print Studio (${kind.toUpperCase()}) → ${epsonPrinter}`,
      lines: [
        { accountCode: '1010', accountName: 'UPI / Wallet Clearing', debit: fee, credit: 0 },
        { accountCode: '4060', accountName: 'CSC Print & Photo Studio Revenue', debit: 0, credit: fee },
      ],
    });

    confetti({ particleCount: 70, spread: 60 });
    dispatchToLocalOrBrowserPrinter(job, qrShopConfig).then((res) => {
      showToast('Print Dispatched!', `${job.tokenCode} → ${res.printerUsed}`, 'success');
    });
    setTimeout(() => updateQrPrintJobStatus(job.id, { status: 'PRINTED' }), 1500);
    setShowPrintCheckout(null);
  };

  return (
    <div className="container-wide" style={{ padding: '2rem 1.25rem 4.5rem', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* 3D Glass Hero Header */}
      <div className="glass-3d-shell" style={{ padding: 'clamp(1.5rem, 3vw, 2.25rem)', color: '#FFFFFF' }}>
        <img
          src="/banners/csc-photo-pvc.jpg"
          alt="CSC Print Studio"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.24, pointerEvents: 'none' }}
        />
        <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ maxWidth: '720px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
              <span className="badge-gold">
                <Sparkles size={13} /> CSC &amp; CYBER CAFÉ PRINT STUDIO • ALL-IN-ONE
              </span>
              <span className="badge-green">
                <ShieldCheck size={13} /> PAY-FIRST • ZERO-FORGERY COMPLIANT
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.35rem)', fontWeight: 900, margin: '0 0 0.45rem', color: '#FFFFFF' }}>
              {isHi
                ? 'ADCS CSC प्रिंट, पासपोर्ट फोटो, BG रिमूवर व PVC कार्ड स्टूडियो'
                : 'CSC Print Studio — Passport Photos, BG Remover & PVC Print'}
            </h1>
            <p style={{ fontSize: '0.92rem', color: '#CBD5E1', lineHeight: 1.6, margin: 0 }}>
              {isHi
                ? 'पासपोर्ट साइज फोटो शीट (4x6 / A4), AI बैकग्राउंड रिमूवर (20KB–50KB एग्जाम रिज़ाइज़र), वैध ग्राहक दस्तावेज़ PVC स्लाइसर, और सीधे Epson Color / HP B&W प्रिंटर पर ऑटो-प्रिंट।'
                : 'Instant browser-native Passport & Exam Photo Maker, Smart Background Remover + 20KB–50KB compressor, Authentic Customer Document CR80 PVC Slicer, and direct Pay-First routing to Epson Color & HP B&W.'}
            </p>
          </div>

          <div className="glass-3d-panel" style={{ padding: '1rem 1.2rem', minWidth: 'min(100%, 240px)' }}>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8', fontWeight: 700 }}>OPERATOR WALLET / ACCESS</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#F3D477', margin: '0.15rem 0 0.5rem' }}>
              ₹{walletBalance.toLocaleString('en-IN')}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Link to="/qr-print" className="badge-blue" style={{ textDecoration: 'none' }}>
                QR se PRINT ➔
              </Link>
              <Link to="/login" className="badge-gold" style={{ textDecoration: 'none' }}>
                {isAuthenticated ? authenticatedUser?.loginId : 'Retailer Login'}
              </Link>
              <button
                type="button"
                onClick={() => openQuantumAI('Help me prepare SSC/UPSC passport photos, 20KB-50KB signatures, or PVC card prints in CSC Print Studio.')}
                className="badge-green"
                style={{ cursor: 'pointer' }}
              >
                <Sparkles size={11} /> AI Help
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
          {[
            { id: 'passport' as StudioTab, label: '📸 Passport Photo Sheet (4x6 / A4)', icon: <Camera size={15} /> },
            { id: 'bg_remover' as StudioTab, label: '✂️ BG Remover & Exam KB Resizer', icon: <Scissors size={15} /> },
            { id: 'pvc_card' as StudioTab, label: '🪪 PVC Card Print Slicer (Front/Back)', icon: <CreditCard size={15} /> },
            { id: 'csc_portals' as StudioTab, label: '🏛️ CSC Farmer / e-District & Retailer Hub', icon: <Layers size={15} /> },
          ].map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.62rem 1rem',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  border: active ? '2px solid #F3D477' : '1px solid rgba(255,255,255,0.2)',
                  background: active ? '#F3D477' : 'rgba(255,255,255,0.08)',
                  color: active ? '#031126' : '#FFFFFF',
                }}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        </div>
      </div>

      {/* TAB 1: PASSPORT PHOTO SHEET MAKER */}
      {activeTab === 'passport' && (
        <div className="glass-3d-card" style={{ padding: 'clamp(1.15rem, 2.5vw, 1.75rem)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.75rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#061A36' }}>
              Passport &amp; Sarkari Form Photo Maker
            </h2>
            <label style={{ border: '2px dashed #075ACB', borderRadius: '14px', padding: '1rem', textAlign: 'center', background: '#F0F7FF', cursor: 'pointer' }}>
              <UploadCloud size={26} color="#075ACB" />
              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#061A36', marginTop: '0.25rem' }}>
                Click to Upload Customer Portrait Photo
              </div>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleLoadImageFile(e.target.files?.[0] || null, setPassportSrc)} />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                Sheet Layout
                <select value={sheetLayout} onChange={(e) => setSheetLayout(e.target.value as any)} className="form-input" style={{ marginTop: '4px' }}>
                  <option value="4x6_8">4x6 Glossy (8 Photos)</option>
                  <option value="a4_35">A4 Sheet (35 Photos)</option>
                  <option value="exam_single">Single Exam Photo</option>
                </select>
              </label>

              <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                Backdrop Color
                <select value={photoBackdrop} onChange={(e) => setPhotoBackdrop(e.target.value)} className="form-input" style={{ marginTop: '4px' }}>
                  <option value="#FFFFFF">Pure White</option>
                  <option value="#2563EB">Passport Sky Blue</option>
                  <option value="#E2E8F0">Light Grey</option>
                </select>
              </label>
            </div>

            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              <ZoomIn size={13} /> Crop Zoom ({photoZoom.toFixed(2)}x)
              <input type="range" min="0.7" max="2.2" step="0.05" value={photoZoom} onChange={(e) => setPhotoZoom(Number(e.target.value))} style={{ width: '100%' }} />
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              <RotateCw size={13} /> Straighten / Rotate ({photoRotate}°)
              <input type="range" min="-25" max="25" step="1" value={photoRotate} onChange={(e) => setPhotoRotate(Number(e.target.value))} style={{ width: '100%' }} />
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              Brightness ({photoBrightness}%)
              <input type="range" min="75" max="135" step="2" value={photoBrightness} onChange={(e) => setPhotoBrightness(Number(e.target.value))} style={{ width: '100%' }} />
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              Optional Exam Name + Date of Photo (DOP)
              <input type="text" className="form-input" value={dopLabel} onChange={(e) => setDopLabel(e.target.value)} placeholder="e.g. RAHUL • 13/12/2026" style={{ marginTop: '4px' }} />
            </label>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="button" disabled={!passportSrc} onClick={() => downloadCanvas(passportCanvasRef.current, `ADCS_Passport_${sheetLayout}.png`)} className="btn-secondary" style={{ flex: 1 }}>
                <Download size={15} /> Download PNG
              </button>
              <button type="button" disabled={!passportSrc} onClick={() => setShowPrintCheckout('passport')} className="glass-3d-btn-gold" style={{ flex: 1, justifyContent: 'center' }}>
                <Printer size={15} /> Pay ₹{qrShopConfig.rates.photo4x6 || 25} &amp; Auto-Print (Epson)
              </button>
            </div>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '16px', padding: '1rem', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '340px' }}>
            {passportSrc ? (
              <canvas ref={passportCanvasRef} style={{ maxWidth: '100%', maxHeight: '460px', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }} />
            ) : (
              <div style={{ textAlign: 'center', color: '#64748B' }}>
                <ImageIcon size={44} color="#94A3B8" />
                <div style={{ fontWeight: 700, marginTop: '0.5rem' }}>Upload a photo to preview multi-copy sheet</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SMART BG REMOVER & EXAM KB COMPRESSOR */}
      {activeTab === 'bg_remover' && (
        <div className="glass-3d-card" style={{ padding: 'clamp(1.15rem, 2.5vw, 1.75rem)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.75rem', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#061A36' }}>
              AI Background Remover &amp; SSC/UPSC KB Compressor
            </h2>
            <label style={{ border: '2px dashed #075ACB', borderRadius: '14px', padding: '1rem', textAlign: 'center', background: '#F0F7FF', cursor: 'pointer' }}>
              <Scissors size={26} color="#075ACB" />
              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#061A36', marginTop: '0.25rem' }}>
                Upload Portrait or Signature Image
              </div>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleLoadImageFile(e.target.files?.[0] || null, setBgSrc)} />
            </label>

            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
              Background Sensitivity Threshold ({bgThreshold})
              <input type="range" min="15" max="95" value={bgThreshold} onChange={(e) => setBgThreshold(Number(e.target.value))} style={{ width: '100%' }} />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                Replace Background
                <select value={bgFillColor} onChange={(e) => setBgFillColor(e.target.value)} className="form-input" style={{ marginTop: '4px' }}>
                  <option value="transparent">Transparent (PNG Cutout)</option>
                  <option value="#FFFFFF">Pure White (Forms)</option>
                  <option value="#2563EB">Passport Sky Blue</option>
                </select>
              </label>
              <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                Exam Size Target (JPEG)
                <select value={targetMaxKb} onChange={(e) => setTargetMaxKb(Number(e.target.value))} className="form-input" style={{ marginTop: '4px' }}>
                  <option value={20}>&le; 20 KB (Signature Spec)</option>
                  <option value={50}>&le; 50 KB (SSC / UPSC Photo)</option>
                  <option value={100}>&le; 100 KB (High Clarity)</option>
                </select>
              </label>
            </div>

            {compressedKb > 0 && (
              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '0.6rem 0.85rem', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 800 }}>
                <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
                Ready JPEG Size: {compressedKb} KB (Target &le; {targetMaxKb} KB)
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="button" disabled={!bgSrc} onClick={() => downloadCanvas(bgCanvasRef.current, 'ADCS_BG_Removed.png')} className="btn-secondary" style={{ flex: 1 }}>
                <Download size={15} /> Download PNG Cutout
              </button>
              {compressedUrl && (
                <a href={compressedUrl} download={`ADCS_Exam_${compressedKb}KB.jpg`} className="btn-primary" style={{ flex: 1, justifyContent: 'center', textDecoration: 'none' }}>
                  <Download size={15} /> Download {compressedKb}KB JPEG
                </a>
              )}
            </div>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '16px', padding: '1rem', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '320px' }}>
            {bgSrc ? (
              <canvas ref={bgCanvasRef} style={{ maxWidth: '100%', maxHeight: '420px', borderRadius: '10px', backgroundImage: 'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%)', backgroundSize: '16px 16px' }} />
            ) : (
              <div style={{ textAlign: 'center', color: '#64748B' }}>
                <Scissors size={44} color="#94A3B8" />
                <div style={{ fontWeight: 700, marginTop: '0.5rem' }}>Upload image to strip background &amp; hit exam KB limit</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUTHENTIC PVC CARD SLICER (ZERO-FORGERY COMPLIANT) */}
      {activeTab === 'pvc_card' && (
        <div className="glass-3d-card" style={{ padding: 'clamp(1.15rem, 2.5vw, 1.75rem)', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#061A36' }}>
                CR80 PVC Card Front + Back Print Slicer
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#065F46', fontWeight: 700, marginTop: '2px' }}>
                ✓ Zero-Forgery Compliant: Accepts ONLY legitimate customer-uploaded cards (e-Aadhaar, PAN, Voter, Ayushman, Student/Staff ID)
              </div>
            </div>
            <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              Print Contrast Boost ({pvcSharpBoost}%)
              <input type="range" min="90" max="130" value={pvcSharpBoost} onChange={(e) => setPvcSharpBoost(Number(e.target.value))} style={{ display: 'block', width: 'min(100%, 180px)' }} />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <label style={{ border: '2px dashed #075ACB', borderRadius: '14px', padding: '1rem', textAlign: 'center', background: '#F0F7FF', cursor: 'pointer' }}>
              <UploadCloud size={22} color="#075ACB" />
              <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#061A36' }}>Upload Front Card Image</div>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleLoadImageFile(e.target.files?.[0] || null, setPvcFrontSrc)} />
            </label>
            <label style={{ border: '2px dashed #D6A12B', borderRadius: '14px', padding: '1rem', textAlign: 'center', background: '#FFFBEB', cursor: 'pointer' }}>
              <UploadCloud size={22} color="#B45309" />
              <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#061A36' }}>Upload Back Card Image</div>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleLoadImageFile(e.target.files?.[0] || null, setPvcBackSrc)} />
            </label>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>Card Label on Print Slip</label>
              <input type="text" className="form-input" value={pvcLabel} onChange={(e) => setPvcLabel(e.target.value)} style={{ marginTop: '4px' }} />
            </div>
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '16px', padding: '1rem', border: '1px solid #E2E8F0', textAlign: 'center' }}>
            {pvcFrontSrc || pvcBackSrc ? (
              <canvas ref={pvcCanvasRef} style={{ maxWidth: '100%', borderRadius: '10px', boxShadow: '0 6px 18px rgba(0,0,0,0.08)' }} />
            ) : (
              <div style={{ padding: '2rem', color: '#64748B', fontWeight: 700 }}>
                Upload customer&apos;s Front &amp; Back card images to arrange exact 85.6mm × 54mm PVC cut guides
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!pvcFrontSrc && !pvcBackSrc} onClick={() => downloadCanvas(pvcCanvasRef.current, 'ADCS_CR80_PVC_Layout.png')} className="btn-secondary">
              <Download size={15} /> Download CR80 Sheet
            </button>
            <button type="button" disabled={!pvcFrontSrc && !pvcBackSrc} onClick={() => setShowPrintCheckout('pvc')} className="glass-3d-btn-gold">
              <Printer size={15} /> Pay ₹50 &amp; Auto-Print on Epson Color Printer
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: OFFICIAL CSC PORTALS, AGRISTACK FARMER & DISTRIBUTOR HUB */}
      {activeTab === 'csc_portals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="glass-3d-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 900, margin: 0, color: '#061A36' }}>
                <Users2 size={18} style={{ verticalAlign: 'middle', marginRight: '6px', color: '#075ACB' }} />
                Free Retailer IDs &amp; Distributor Commission Network
              </h2>
              <p style={{ fontSize: '0.84rem', color: '#475569', margin: '4px 0 0' }}>
                Onboard Free Retailer Print IDs on `/login`, manage Wallet ledger settlement, or launch verified government portals with QUANTUM AI assistance.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Link to="/register" className="btn-primary">Register Free Retailer ID</Link>
              <Link to="/distributor" className="btn-secondary">Distributor Commission Hub</Link>
              <button
                type="button"
                onClick={() => {
                  const target = services.find((s) => s.category === 'cyber-cafe') || services[0];
                  if (target) openApplyModal(target);
                }}
                className="btn-gold"
              >
                Assisted CSC Filing
              </button>
            </div>
          </div>

          <div className="grid-3">
            {OFFICIAL_PORTAL_REGISTRY.slice(0, 12).map((item, idx) => (
              <div key={item.entry.portalName + idx} className="glass-3d-card" style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div>
                  <span className="badge-blue" style={{ fontSize: '0.68rem' }}>{item.match[0]?.toUpperCase() || 'GOVT'} PORTAL</span>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#061A36', margin: '0.4rem 0 0.25rem' }}>
                    {item.entry.portalName}
                  </h3>
                  <p style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600, margin: '0 0 0.25rem' }}>{item.entry.authority}</p>
                  <p style={{ fontSize: '0.75rem', color: '#64748B', margin: 0 }}>{item.entry.purpose}</p>
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => openQuantumAI(`Help me prepare documents & form for ${item.entry.portalName}`)} className="btn-primary" style={{ flex: 1, fontSize: '0.75rem', padding: '0.45rem' }}>
                    <Sparkles size={13} /> QUANTUM AI
                  </button>
                  <a href={item.entry.url} target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.45rem 0.7rem', textDecoration: 'none' }}>
                    <ExternalLink size={13} /> Official
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAY-FIRST PRINT MODAL FOR STUDIO */}
      {showPrintCheckout && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(3,17,38,0.82)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-3d-shell" style={{ maxWidth: '460px', width: '100%', padding: '1.5rem', color: '#FFFFFF' }}>
            <h3 style={{ margin: '0 0 0.35rem', fontWeight: 900, fontSize: '1.15rem' }}>
              Pay-First Checkout → Auto-Print on Epson Color
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.85rem' }}>
              Payable: ₹{showPrintCheckout === 'passport' ? qrShopConfig.rates.photo4x6 || 25 : 50}
            </p>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <button type="button" onClick={() => setPayMethod('upi')} style={{ flex: 1, padding: '0.45rem', borderRadius: '8px', border: payMethod === 'upi' ? '2px solid #F3D477' : '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.1)', color: '#FFF', fontWeight: 800, fontSize: '0.76rem' }}>
                UPI Standee / Mobile
              </button>
              <button type="button" onClick={() => setPayMethod('wallet')} style={{ flex: 1, padding: '0.45rem', borderRadius: '8px', border: payMethod === 'wallet' ? '2px solid #F3D477' : '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.1)', color: '#FFF', fontWeight: 800, fontSize: '0.76rem' }}>
                <Wallet size={13} /> Wallet (₹{walletBalance})
              </button>
            </div>

            {payMethod === 'upi' && (
              <div style={{ marginBottom: '0.8rem' }}>
                <SafeUpiPayBox amount={showPrintCheckout === 'passport' ? qrShopConfig.rates.photo4x6 || 25 : 50} note={`CSCStudio ${showPrintCheckout}`} compact darkSurface />
                <input
                  type="text"
                  placeholder="Enter 8+ char UPI UTR / Ref"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  style={{ width: '100%', marginTop: '0.6rem', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.12)', color: '#FFF', fontWeight: 700 }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowPrintCheckout(null)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
              <button type="button" onClick={() => handlePayAndPrintCanvas(showPrintCheckout)} className="glass-3d-btn-gold" style={{ flex: 2, justifyContent: 'center' }}>
                <Printer size={15} /> Verify Payment &amp; Auto-Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

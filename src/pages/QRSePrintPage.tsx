import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  QrCode,
  Printer,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Wallet,
  CreditCard,
  Banknote,
  Copy,
  Check,
  Lock,
  Download,
  ExternalLink,
  Sliders,
  Layers,
  Zap,
  Monitor,
  ArrowRight,
  Plus,
  Minus,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../store/AppContext';
import { ScannableQRImage } from '../components/common/ScannableQRImage';
import { SafeUpiPayBox } from '../components/common/SafeUpiPayBox';
import { printBrandedADCSDocument } from '../utils/documentBranding';
import {
  calculateQRPrintQuote,
  checkLocalPrintBridgeStatus,
  countPagesInRange,
  dispatchToLocalOrBrowserPrinter,
  executeRealBrowserPrint,
  formatFileBytes,
  inspectUploadedPrintFile,
  printCounterQRStandee,
  triggerFranchiseAgentDownload,
} from '../utils/qrPrintEngine';
import { QRPrintFileItem, QRPrintJob } from '../types';

type HubTab = 'customer' | 'operator' | 'services_plans';
type PayMethod = 'upi' | 'wallet' | 'card' | 'counter_cash';

export const QRSePrintPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    language,
    services,
    openApplyModal,
    walletBalance,
    setWalletBalance,
    qrShopConfig,
    updateQrShopConfig,
    qrPrintJobs,
    createQrPrintJob,
    updateQrPrintJobStatus,
    shredQrPrintJobFile,
    recordJournalEntry,
    showToast,
    isAuthenticated,
    authenticatedUser,
    setRequestedAuthPanel,
    setIsAuthModalOpen,
  } = useApp();

  const canAccessOperatorTab =
    isAuthenticated && ['cafe_operator', 'vle', 'admin'].includes(authenticatedUser?.role || '');

  const isHi = language === 'hi';
  const urlMode = searchParams.get('mode');
  const urlShop = searchParams.get('shop');
  const initialMode: HubTab = urlMode === 'operator' ? 'operator' : urlMode === 'services' ? 'services_plans' : 'customer';
  const [activeTab, setActiveTab] = useState<HubTab>(initialMode);

  useEffect(() => {
    if (urlMode === 'operator') setActiveTab('operator');
    else if (urlMode === 'services') setActiveTab('services_plans');
    else if (urlMode === 'customer') setActiveTab('customer');
  }, [urlMode]);

  useEffect(() => {
    if (urlShop && urlShop.trim().toUpperCase() !== qrShopConfig.shopCode) {
      updateQrShopConfig({ shopCode: urlShop.trim().toUpperCase() });
    }
  }, [urlShop]);

  // Customer Scan-Pay-Print State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<QRPrintFileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Print Options
  const [colorMode, setColorMode] = useState<'bw' | 'color' | 'photo'>('bw');
  const [sides, setSides] = useState<'single' | 'double'>('single');
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'Legal' | '4x6 Photo'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [pageRangeMode, setPageRangeMode] = useState<'all' | 'custom'>('all');
  const [pageRangeText, setPageRangeText] = useState('1-2');
  const [copies, setCopies] = useState(1);
  const [lamination, setLamination] = useState(false);
  const [spiralBinding, setSpiralBinding] = useState(false);
  const [priorityQueue, setPriorityQueue] = useState(false);
  const [couponCode, setCouponCode] = useState('');

  // Payment & Active Job State
  const [paymentMethod, setPaymentMethod] = useState<PayMethod>('upi');
  const [qrStyleMode, setQrStyleMode] = useState<'dynamic_upi' | 'paytm_standee'>('dynamic_upi');
  const [utrInput, setUtrInput] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSubmittingJob, setIsSubmittingJob] = useState(false);
  const [activeCompletedJobId, setActiveCompletedJobId] = useState<string | null>(null);
  const [shredCountdown, setShredCountdown] = useState<number | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState<{ connected: boolean; shopCode?: string; hpPrinter?: string; epsonPrinter?: string }>({
    connected: false,
  });

  const autoSpooledJobIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    const probe = () => {
      checkLocalPrintBridgeStatus().then((st) => {
        if (active) setBridgeStatus(st);
      });
    };
    probe();
    const timer = setInterval(probe, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Operator Kiosk Auto-Spooler: automatically prints paid mobile/customer jobs to HP (B&W) or Epson (Color)
  useEffect(() => {
    if (activeTab !== 'operator' || !canAccessOperatorTab || !qrShopConfig.autoPrintEnabled) return;
    const pendingAuto = qrPrintJobs.filter(
      (j) => j.status === 'AUTO_PRINTING' && j.paymentStatus === 'PAID' && !autoSpooledJobIdsRef.current.has(j.id)
    );
    for (const job of pendingAuto) {
      autoSpooledJobIdsRef.current.add(job.id);
      dispatchToLocalOrBrowserPrinter(job, qrShopConfig).then((res) => {
        showToast(
          isHi ? 'मोबाइल QR जॉब ऑटो-प्रिंट!' : 'Incoming Paid QR Job Auto-Printed!',
          `${job.tokenCode} → ${res.printerUsed}`,
          'success'
        );
        setTimeout(() => {
          updateQrPrintJobStatus(job.id, { status: 'PRINTED' });
        }, 1500);
      });
    }
  }, [activeTab, canAccessOperatorTab, qrPrintJobs, qrShopConfig]);

  // Operator Filter & Plan State
  const [queueFilter, setQueueFilter] = useState<'all' | 'active' | 'approval' | 'completed'>('all');
  const [activeLicensePlan, setActiveLicensePlan] = useState<string>(() => {
    try {
      return localStorage.getItem('adcs_qrp_license_plan') || 'FREE DEMO';
    } catch {
      return 'FREE DEMO';
    }
  });

  const shopOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://ds.akuldravin.com';
  const customerScanUrl = `${shopOrigin}/qr-print?mode=customer&shop=${encodeURIComponent(qrShopConfig.shopCode)}`;

  const totalDetectedPages = useMemo(() => {
    if (uploadedFiles.length === 0) return 1;
    return uploadedFiles.reduce((sum, f) => sum + Math.max(1, f.detectedPages || 1), 0);
  }, [uploadedFiles]);

  const billablePages = useMemo(() => {
    if (pageRangeMode === 'all') return totalDetectedPages;
    return countPagesInRange(pageRangeText, totalDetectedPages);
  }, [pageRangeMode, pageRangeText, totalDetectedPages]);

  const quote = useMemo(
    () =>
      calculateQRPrintQuote({
        shop: qrShopConfig,
        colorMode,
        sides,
        paperSize,
        billablePages,
        copies,
        lamination,
        spiralBinding,
        priorityQueue,
        couponCode,
      }),
    [qrShopConfig, colorMode, sides, paperSize, billablePages, copies, lamination, spiralBinding, priorityQueue, couponCode]
  );

  const dynamicUpiUri = useMemo(() => {
    const note = `QRPrint ${qrShopConfig.shopCode}`;
    return `upi://pay?pa=${encodeURIComponent(qrShopConfig.upiVpa)}&pn=${encodeURIComponent(
      qrShopConfig.upiMerchantName
    )}&am=${quote.totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
  }, [qrShopConfig.upiVpa, qrShopConfig.upiMerchantName, qrShopConfig.shopCode, quote.totalAmount]);

  const activeJob = useMemo(
    () => qrPrintJobs.find((j) => j.id === activeCompletedJobId) || null,
    [qrPrintJobs, activeCompletedJobId]
  );

  // Auto-delete countdown effect for active printed job
  useEffect(() => {
    if (shredCountdown === null || !activeCompletedJobId) return;
    if (shredCountdown <= 0) {
      shredQrPrintJobFile(activeCompletedJobId);
      setShredCountdown(null);
      showToast(
        isHi ? 'फाइल सुरक्षित रूप से डिलीट हो गई' : 'Zero-Retention Privacy Wipe Complete',
        isHi ? 'प्रिंट पूरा होने के बाद दस्तावेज़ सर्वर और PC से हट गया।' : 'Customer document permanently erased from local & cloud spooler.',
        'info'
      );
      return;
    }
    const timer = setTimeout(() => setShredCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [shredCountdown, activeCompletedJobId]);

  const copyText = (text: string, key: string, label: string) => {
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    setCopiedKey(key);
    showToast(isHi ? 'कॉपी हो गया' : 'Copied', `${label} ${isHi ? 'कॉपी किया गया' : 'copied to clipboard'}`, 'success');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 8);
    const inspected = await Promise.all(files.map((f) => inspectUploadedPrintFile(f)));
    setUploadedFiles((prev) => [...prev, ...inspected]);
    showToast(
      isHi ? 'दस्तावेज़ अपलोड हुआ' : 'Document(s) Ready',
      `${inspected.length} ${isHi ? 'फ़ाइल जोड़ी गई' : 'file(s) added to print queue'}`,
      'success'
    );
  };

  const handleLoadSampleDoc = (sampleType: 'aadhaar' | 'resume' | 'admit') => {
    const samples: Record<'aadhaar' | 'resume' | 'admit', QRPrintFileItem> = {
      aadhaar: {
        id: `sample-aadhaar-${Date.now()}`,
        fileName: 'Aadhaar_eCard_Print.txt',
        fileSizeBytes: 184320,
        mimeType: 'text/plain',
        detectedPages: 1,
        textPreview:
          'ADCS PRINT PREVIEW • SAMPLE DOCUMENT\nName: Rahul Kumar Sharma\nDocument: Aadhaar PVC / A4 Print Copy\nPrint Spec: High-Contrast Crisp Output\nPrivacy Mode: Auto-Delete After Print Enabled',
      },
      resume: {
        id: `sample-resume-${Date.now()}`,
        fileName: 'Resume_Curriculum_Vitae_2026.txt',
        fileSizeBytes: 428100,
        mimeType: 'text/plain',
        detectedPages: 2,
        textPreview:
          'CURRICULUM VITAE • SAMPLE 2-PAGE DOCUMENT\nCandidate: Priya Kumari | Software & Digital Operations\nSkills: React, TypeScript, GST Portal, Cyber Operations, Cloud Print\nEducation: B.Tech Computer Science (First Class Distinction)',
      },
      admit: {
        id: `sample-admit-${Date.now()}`,
        fileName: 'SSC_CGL_Admit_Card_2026.txt',
        fileSizeBytes: 512000,
        mimeType: 'text/plain',
        detectedPages: 3,
        textPreview:
          'EXAMINATION HALL TICKET • SAMPLE 3-PAGE ADMIT CARD\nRoll No: 2201498120 | Exam Center: Patna Digital Zone 04\nReporting Time: 08:30 AM | Instructions Attached on Pages 2-3',
      },
    };
    setUploadedFiles((prev) => [...prev, samples[sampleType]]);
    showToast(isHi ? 'सैंपल फ़ाइल जोड़ी गई' : 'Sample Document Loaded', samples[sampleType].fileName, 'info');
  };

  const speakSoundbox = (amount: number, token: string) => {
    if (!qrShopConfig.soundboxAlertsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const utterance = new SpeechSynthesisUtterance(
        `QR se Print par ${amount} rupaye prapt hue. Token ${token} auto print ho raha hai.`
      );
      utterance.lang = 'hi-IN';
      utterance.rate = 0.96;
      window.speechSynthesis.speak(utterance);
    } catch {}
  };

  const handlePayAndPrint = (instantAutoVerify = false) => {
    if (uploadedFiles.length === 0) {
      showToast(
        isHi ? 'फ़ाइल चुनें' : 'Upload Required',
        isHi ? 'कृपया पहले प्रिंट करने के लिए PDF, फोटो या दस्तावेज़ अपलोड करें।' : 'Please upload a PDF, image, or document first.',
        'warning'
      );
      return;
    }

    if (paymentMethod === 'wallet' && walletBalance < quote.totalAmount) {
      showToast(
        isHi ? 'वॉलेट बैलेंस कम है' : 'Insufficient Wallet Balance',
        `Available: ₹${walletBalance.toLocaleString('en-IN')}, Required: ₹${quote.totalAmount}`,
        'error'
      );
      return;
    }

    let finalUtr = utrInput.trim().toUpperCase();
    let finalTxn = `TXN-QRP-${Math.floor(100000 + Math.random() * 899999)}`;

    if (paymentMethod === 'upi' && !instantAutoVerify && finalUtr.length < 8) {
      showToast(
        isHi ? 'पेमेंट UTR नंबर आवश्यक' : 'UTR / Reference Required Before Printing',
        isHi ? 'प्रिंट शुरू करने से पहले UPI भुगतान का 8+ अंकों का UTR/RRN नंबर दर्ज करें।' : 'Payment is required before printing: enter your 8+ character UPI UTR/RRN.',
        'warning'
      );
      return;
    }

    if (paymentMethod === 'card' && finalUtr.length < 8) {
      showToast(
        isHi ? 'ट्रांजैक्शन रेफरेंस आवश्यक' : 'Payment Reference Required',
        isHi ? 'कार्ड/गेटवे पेमेंट का ट्रांजैक्शन रेफरेंस नंबर दर्ज करें।' : 'Enter payment gateway transaction reference before auto-printing.',
        'warning'
      );
      return;
    }

    if (!finalUtr && paymentMethod !== 'counter_cash') {
      finalUtr = `4319${Math.floor(10000000 + Math.random() * 89999999)}`;
      setUtrInput(finalUtr);
    }

    setIsSubmittingJob(true);

    setTimeout(() => {
      if (paymentMethod === 'wallet') {
        setWalletBalance((prev) => Math.max(0, prev - quote.totalAmount));
      }

      const isCounterCash = paymentMethod === 'counter_cash';
      const jobStatus: QRPrintJob['status'] =
        isCounterCash || qrShopConfig.requireCounterApproval || !qrShopConfig.autoPrintEnabled
          ? 'AWAITING_APPROVAL'
          : 'AUTO_PRINTING';

      const createdJob = createQrPrintJob({
        shopCode: qrShopConfig.shopCode,
        customerName: customerName.trim() || (isHi ? 'QR वॉक-इन ग्राहक' : 'Walk-in QR Customer'),
        customerPhone: customerPhone.trim() || '+91 98000 00000',
        files: uploadedFiles,
        totalFilesCount: uploadedFiles.length,
        colorMode,
        sides,
        paperSize,
        orientation,
        pageRangeMode,
        pageRangeText: pageRangeMode === 'all' ? `1-${totalDetectedPages}` : pageRangeText,
        billablePagesPerCopy: billablePages,
        copies,
        addOns: { lamination, spiralBinding, priorityQueue },
        subtotal: quote.subtotal,
        discountAmount: quote.discountAmount,
        couponCode: couponCode.trim() || undefined,
        totalAmount: quote.totalAmount,
        paymentMethod,
        paymentStatus: isCounterCash ? 'COUNTER_PENDING' : 'PAID',
        utrNumber: finalUtr || undefined,
        transactionId: isCounterCash ? undefined : finalTxn,
        assignedPrinter: quote.assignedPrinter,
        status: jobStatus,
      });

      // Post to Double-Entry General Ledger
      const baseAmt = Number((quote.totalAmount / 1.18).toFixed(2));
      const gstAmt = Number((quote.totalAmount - baseAmt).toFixed(2));
      recordJournalEntry({
        date: new Date().toISOString().split('T')[0],
        reference: createdJob.tokenCode,
        description: `QR se PRINT (${createdJob.colorMode.toUpperCase()} • ${billablePages}p × ${copies}cp) — ${createdJob.customerName}`,
        lines: [
          {
            accountCode: isCounterCash ? '1001' : '1010',
            accountName: isCounterCash ? 'Cash Counter Drawer' : 'UPI / Digital Payment Clearing',
            debit: quote.totalAmount,
            credit: 0,
          },
          { accountCode: '4060', accountName: 'QR se PRINT Cloud Printing Revenue', debit: 0, credit: baseAmt },
          { accountCode: '2010', accountName: 'GST Output Tax Payable (18%)', debit: 0, credit: gstAmt },
        ],
      });

      setActiveCompletedJobId(createdJob.id);
      setIsSubmittingJob(false);

      if (jobStatus === 'AUTO_PRINTING') {
        autoSpooledJobIdsRef.current.add(createdJob.id);
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 } });
        speakSoundbox(quote.totalAmount, createdJob.tokenCode);

        // Automatically dispatch directly to HP (B&W) or Epson (Color) via Local Print Bridge or Browser Spooler
        dispatchToLocalOrBrowserPrinter(createdJob, qrShopConfig).then((dispatchRes) => {
          showToast(
            isHi ? 'पेमेंट सफल • ऑटो-प्रिंट शुरू!' : 'Payment Verified • Auto-Printing Now!',
            `${createdJob.tokenCode} → ${dispatchRes.printerUsed}`,
            'success'
          );
        });

        // Simulate printer spool completion + trigger optional auto-delete countdown
        setTimeout(() => {
          updateQrPrintJobStatus(createdJob.id, { status: 'PRINTED' });
          if (qrShopConfig.autoDeleteAfterPrint) {
            setShredCountdown(qrShopConfig.autoDeleteDelaySeconds || 15);
          }
        }, 1600);
      } else {
        showToast(
          isHi ? 'काउंटर अप्रूवल क्यू में भेजा गया' : 'Sent to Counter Approval Queue',
          `Token ${createdJob.tokenCode} • ${isHi ? 'ऑपरेटर अप्रूव करते ही प्रिंट होगा' : 'Operator will approve & release print'}`,
          'info'
        );
      }
    }, 650);
  };

  const handlePrintJobReceipt = (job: QRPrintJob) => {
    const baseAmt = Number((job.totalAmount / 1.18).toFixed(2));
    const gstAmt = Number((job.totalAmount - baseAmt).toFixed(2));
    printBrandedADCSDocument({
      title: 'QR se PRINT — Official Cloud Print & Payment Receipt',
      documentType: 'QR PRINT TAX RECEIPT',
      documentNumber: job.tokenCode,
      issuedDate: new Date(job.createdAt).toLocaleString('en-IN'),
      rows: [
        { label: 'Print Token / Job ID', value: `${job.tokenCode} (${job.id})` },
        { label: 'Shop / Center', value: `${qrShopConfig.shopName} (${job.shopCode})` },
        { label: 'Customer', value: `${job.customerName} (${job.customerPhone})` },
        { label: 'Documents', value: job.files.map((f) => f.fileName).join(', ') },
        { label: 'Print Settings', value: `${job.colorMode.toUpperCase()} • ${job.sides} • ${job.paperSize} • ${job.billablePagesPerCopy}p × ${job.copies}cp` },
        { label: 'Assigned Printer', value: job.assignedPrinter },
        { label: 'Payment Proof / UTR', value: job.utrNumber ? `${job.paymentMethod.toUpperCase()} • UTR: ${job.utrNumber}` : job.paymentMethod.toUpperCase() },
        { label: 'Privacy Auto-Delete', value: job.filesShredded ? 'SHREDDED (0% File Retention)' : 'Scheduled Auto-Wipe Active' },
      ],
      amountSummary: {
        subtotal: baseAmt,
        tax: gstAmt,
        total: job.totalAmount,
        currency: '₹',
        paymentStatus: job.paymentStatus,
      },
    });
  };

  // Operator KPI Metrics
  const todayRevenue = useMemo(
    () => qrPrintJobs.reduce((acc, j) => acc + (j.paymentStatus === 'PAID' ? j.totalAmount : 0), 0),
    [qrPrintJobs]
  );
  const totalPagesPrinted = useMemo(
    () => qrPrintJobs.reduce((acc, j) => acc + j.billablePagesPerCopy * j.copies, 0),
    [qrPrintJobs]
  );
  const pendingApprovalCount = useMemo(
    () => qrPrintJobs.filter((j) => j.status === 'AWAITING_APPROVAL').length,
    [qrPrintJobs]
  );

  const filteredOperatorJobs = useMemo(() => {
    return qrPrintJobs.filter((j) => {
      if (queueFilter === 'active') return j.status === 'AUTO_PRINTING';
      if (queueFilter === 'approval') return j.status === 'AWAITING_APPROVAL';
      if (queueFilter === 'completed') return j.status === 'PRINTED' || j.status === 'SHREDDED';
      return true;
    });
  }, [qrPrintJobs, queueFilter]);

  const highlightedServices = useMemo(() => {
    const priorityCats = ['cyber-cafe', 'government', 'documents', 'business', 'bills', 'astrology'];
    return [...services]
      .sort((a, b) => priorityCats.indexOf(a.category) - priorityCats.indexOf(b.category))
      .slice(0, 12);
  }, [services]);

  return (
    <div style={{ minHeight: '100vh', padding: '1.75rem 0 4.5rem' }}>
      <div className="container-wide" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        {/* ================================================================ */}
        {/* 1. 3D GLASS HERO SHELL — QR se PRINT CLOUD AUTO-PRINT ENGINE     */}
        {/* ================================================================ */}
        <section className="glass-3d-shell" style={{ padding: 'clamp(1.5rem, 3vw, 2.5rem)', color: '#FFFFFF' }}>
          {/* Ambient radial glow orbs */}
          <div
            style={{
              position: 'absolute',
              top: '-60px',
              right: '-40px',
              width: '260px',
              height: '260px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(0, 186, 242, 0.35) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-70px',
              left: '15%',
              width: '240px',
              height: '240px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(243, 212, 119, 0.22) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.5rem',
            }}
          >
            <div style={{ maxWidth: '740px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.32rem 0.85rem',
                    borderRadius: '999px',
                    background: 'rgba(0, 186, 242, 0.2)',
                    border: '1px solid #00BAF2',
                    color: '#7DD3FC',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                  }}
                >
                  <QrCode size={14} />
                  <span>{isHi ? 'QR से प्रिंट • क्लाउड ऑटो-प्रिंट इंजन' : 'QR se PRINT • CLOUD AUTO-PRINT OS'}</span>
                </span>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.32rem 0.8rem',
                    borderRadius: '999px',
                    background: 'rgba(16, 185, 129, 0.18)',
                    border: '1px solid #34D399',
                    color: '#6EE7B7',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                  }}
                >
                  <ShieldCheck size={14} />
                  <span>{isHi ? '0% कमीशन • ऑटो-डिलीट प्राइवेसी' : '0% Commission • Auto-Delete Privacy'}</span>
                </span>
              </div>

              <h1 style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.6rem' }}>
                {isHi
                  ? 'QR कोड स्कैन करें, पेमेंट करें और तुरंत प्रिंट पाएं!'
                  : 'Scan QR Code, Pay Online & Auto-Print Instantly'}
              </h1>
              <p style={{ fontSize: '0.96rem', color: '#CBD5E1', lineHeight: 1.6, margin: 0 }}>
                {isHi
                  ? 'WhatsApp, ईमेल या पेनड्राइव की झंझट खत्म। ग्राहक काउंटर QR स्कैन करके PDF/फोटो अपलोड करें, UPI से पेमेंट करें और सीधे साइबर कैफे प्रिंटर से प्रिंट निकलवाएं।'
                  : 'Eliminate WhatsApp files, pen drives, and counter queues. Customers scan the counter QR, customize pages/color/duplex, pay via UPI, and trigger instant auto-printing with automatic file deletion.'}
              </p>
            </div>

            {/* Live Shop Status 3D Glass Telemetry Box */}
            <div
              className="glass-3d-panel"
              style={{
                padding: '1.1rem 1.25rem',
                minWidth: '255px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#F3D477', letterSpacing: '0.05em' }}>
                  {qrShopConfig.shopCode}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: '#34D399',
                  }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#34D399' }} />
                  <span>{qrShopConfig.autoPrintEnabled ? 'AUTO-PRINT LIVE' : 'APPROVAL MODE'}</span>
                </span>
              </div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FFFFFF' }}>{qrShopConfig.shopName}</div>
              <div style={{ fontSize: '0.76rem', color: '#CBD5E1' }}>
                {qrShopConfig.printers.filter((p) => p.status === 'ONLINE').length} Printers Online • UPI: <strong style={{ color: '#7DD3FC' }}>{qrShopConfig.upiVpa}</strong>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.2rem' }}>
                <button
                  type="button"
                  onClick={() => printCounterQRStandee(qrShopConfig, customerScanUrl)}
                  className="glass-3d-btn-gold"
                  style={{ padding: '0.45rem 0.85rem', minHeight: '36px', fontSize: '0.76rem', flex: 1 }}
                >
                  <Printer size={14} />
                  <span>{isHi ? 'QR पोस्टर प्रिंट' : 'Print QR Poster'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3D Glass Mode Switcher Tabs */}
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              marginTop: '1.65rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid rgba(255,255,255,0.14)',
            }}
          >
            {[
              {
                key: 'customer' as HubTab,
                icon: <QrCode size={16} />,
                label: isHi ? '1. QR स्कैन & प्रिंट (ग्राहक)' : '1. Scan QR & Print (Customer)',
              },
              {
                key: 'operator' as HubTab,
                icon: <Monitor size={16} />,
                label: isHi
                  ? `2. शॉप QR, प्रिंटर एजेंट व क्यू (${qrPrintJobs.length})`
                  : `2. Counter QR & Print Agent (${qrPrintJobs.length})`,
              },
              {
                key: 'services_plans' as HubTab,
                icon: <Layers size={16} />,
                label: isHi ? '3. सभी अपडेटेड सेवाएँ व प्लान्स' : '3. All Services & Software Plans',
              },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.65rem 1.2rem',
                    borderRadius: '14px',
                    fontSize: '0.86rem',
                    fontWeight: 800,
                    background: active
                      ? 'linear-gradient(135deg, #F3D477 0%, #D6A12B 100%)'
                      : 'rgba(255, 255, 255, 0.1)',
                    color: active ? '#061A36' : '#E2E8F0',
                    border: active ? '1.5px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.22)',
                    boxShadow: active ? '0 8px 22px rgba(243, 212, 119, 0.35)' : 'none',
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* TAB 1: CUSTOMER SELF-SERVICE SCAN-PAY-PRINT FLOW                 */}
        {/* ================================================================ */}
        {activeTab === 'customer' && (
          <div className="qrp-two-col">
            {/* LEFT COLUMN: UPLOAD + CUSTOMIZE */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* STEP 1: DOCUMENT UPLOAD (3D GLASS CARD) */}
              <div className="glass-3d-card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #00BAF2 0%, #075ACB 100%)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                      }}
                    >
                      1
                    </div>
                    <div>
                      <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                        {isHi ? 'दस्तावेज़ अपलोड करें (PDF, फोटो, Word)' : 'Upload Documents (PDF, Photos, Word, TXT)'}
                      </h2>
                      <div style={{ fontSize: '0.78rem', color: 'var(--adcs-muted)' }}>
                        {isHi ? 'प्रिंट होने के बाद फ़ाइल स्वतः डिलीट हो जाएगी' : 'Zero-retention privacy: files auto-delete right after printing'}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.4rem' }}>
                        <span className="badge-blue" style={{ fontSize: '0.7rem' }}>
                          B&W → {bridgeStatus.hpPrinter || 'HP LaserJet'}
                        </span>
                        <span className="badge-gold" style={{ fontSize: '0.7rem' }}>
                          Color → {bridgeStatus.epsonPrinter || 'Epson EcoTank'}
                        </span>
                        <span className={bridgeStatus.connected ? 'badge-green' : 'badge-pill'} style={{ fontSize: '0.7rem' }}>
                          {bridgeStatus.connected ? 'Direct OS Print Bridge: ONLINE' : 'Browser Auto-Spooler Ready'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Demo Loaders */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={() => handleLoadSampleDoc('aadhaar')}
                      className="badge-blue"
                      style={{ cursor: 'pointer' }}
                    >
                      + Sample Aadhaar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSampleDoc('resume')}
                      className="badge-gold"
                      style={{ cursor: 'pointer' }}
                    >
                      + Sample 2p Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSampleDoc('admit')}
                      className="badge-green"
                      style={{ cursor: 'pointer' }}
                    >
                      + Sample 3p Admit Card
                    </button>
                  </div>
                </div>

                {/* Drag & Drop Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: isDragging ? '2px dashed #00BAF2' : '2px dashed #93C5FD',
                    background: isDragging ? 'rgba(0, 186, 242, 0.12)' : 'rgba(7, 90, 203, 0.04)',
                    borderRadius: '18px',
                    padding: '1.75rem 1.25rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                    style={{ display: 'none' }}
                  />
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '16px',
                      background: 'linear-gradient(135deg, #075ACB 0%, #00BAF2 100%)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 0.75rem',
                      boxShadow: '0 8px 20px rgba(7, 90, 203, 0.25)',
                    }}
                  >
                    <UploadCloud size={26} />
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--adcs-text)' }}>
                    {isHi ? 'फ़ाइल यहाँ ड्रैग करें या क्लिक करके चुनें' : 'Tap to Select or Drag & Drop Files Here'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--adcs-muted)', marginTop: '0.25rem' }}>
                    PDF, JPG, PNG, DOCX, XLSX, PPTX, TXT • Multi-file batch supported
                  </div>
                </div>

                {/* Uploaded Files Preview List */}
                {uploadedFiles.length > 0 && (
                  <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {uploadedFiles.map((file) => {
                      const isImg = file.mimeType.startsWith('image/') && file.previewDataUrl;
                      return (
                        <div
                          key={file.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.85rem',
                            padding: '0.75rem 0.95rem',
                            borderRadius: '14px',
                            background: 'var(--adcs-surface-subtle)',
                            border: '1px solid var(--adcs-border)',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: 1 }}>
                            {isImg ? (
                              <img
                                src={file.previewDataUrl}
                                alt={file.fileName}
                                style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #CBD5E1' }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '44px',
                                  height: '44px',
                                  borderRadius: '10px',
                                  background: '#EFF6FF',
                                  color: '#075ACB',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                {file.mimeType.startsWith('image/') ? <ImageIcon size={20} /> : <FileText size={20} />}
                              </div>
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--adcs-text)', wordBreak: 'break-word' }}>
                                {file.fileName}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--adcs-muted)' }}>
                                {formatFileBytes(file.fileSizeBytes)} • {file.detectedPages} {isHi ? 'पेज' : 'page(s)'}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--adcs-muted)' }}>
                              Pages:
                              <input
                                type="number"
                                min={1}
                                max={500}
                                value={file.detectedPages}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 1);
                                  setUploadedFiles((prev) =>
                                    prev.map((item) => (item.id === file.id ? { ...item, detectedPages: val } : item))
                                  );
                                }}
                                style={{
                                  width: '56px',
                                  marginLeft: '0.35rem',
                                  padding: '0.25rem 0.4rem',
                                  borderRadius: '6px',
                                  border: '1px solid var(--adcs-border-strong)',
                                  background: 'var(--adcs-surface)',
                                  color: 'var(--adcs-text)',
                                  fontWeight: 700,
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => setUploadedFiles((prev) => prev.filter((item) => item.id !== file.id))}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                background: '#FEF2F2',
                                color: '#DC2626',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                              title="Remove file"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* STEP 2: PRINT CUSTOMIZATION (3D GLASS CARD) */}
              <div className="glass-3d-card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.15rem' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                    }}
                  >
                    2
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                      {isHi ? 'प्रिंट सेटिंग्स और कॉपी चुनें' : 'Customize Print Options & Copies'}
                    </h2>
                    <div style={{ fontSize: '0.78rem', color: 'var(--adcs-muted)' }}>
                      {isHi ? 'कलर, साइड, पेपर साइज, पेज रेंज व लैमिनेशन' : 'Color mode, duplex, paper size, page range & finishing'}
                    </div>
                  </div>
                </div>

                {/* Color Mode Selector */}
                <div style={{ marginBottom: '1rem' }}>
                  <div className="form-label" style={{ marginBottom: '0.45rem' }}>
                    {isHi ? 'प्रिंट क्वालिटी व कलर' : 'Print Mode'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
                    {[
                      {
                        id: 'bw' as const,
                        title: isHi ? 'ब्लैक एंड व्हाइट' : 'Black & White',
                        price: `₹${qrShopConfig.rates.bwSingle}/pg`,
                        desc: isHi ? 'सस्ता लेज़र प्रिंट' : 'Crisp Laser Print',
                      },
                      {
                        id: 'color' as const,
                        title: isHi ? 'फुल कलर प्रिंट' : 'Full Color HD',
                        price: `₹${qrShopConfig.rates.colorSingle}/pg`,
                        desc: isHi ? 'डॉक्यूमेंट्स व चार्ट्स' : 'Vibrant Color Ink',
                      },
                      {
                        id: 'photo' as const,
                        title: isHi ? '4x6 ग्लॉसी फोटो' : '4x6 Glossy Photo',
                        price: `₹${qrShopConfig.rates.photo4x6}/sheet`,
                        desc: isHi ? 'पासपोर्ट व फोटो पेपर' : 'High-Gloss Photo Sheet',
                      },
                    ].map((opt) => {
                      const selected = colorMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setColorMode(opt.id);
                            if (opt.id === 'photo') {
                              setPaperSize('4x6 Photo');
                              setSides('single');
                            } else if (paperSize === '4x6 Photo') {
                              setPaperSize('A4');
                            }
                          }}
                          style={{
                            padding: '0.85rem',
                            borderRadius: '14px',
                            textAlign: 'left',
                            border: selected ? '2px solid #075ACB' : '1px solid var(--adcs-border)',
                            background: selected ? 'var(--adcs-primary-soft)' : 'var(--adcs-surface)',
                            boxShadow: selected ? '0 8px 18px rgba(7, 90, 203, 0.14)' : 'none',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--adcs-text)' }}>{opt.title}</span>
                            <span className="badge-blue">{opt.price}</span>
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adcs-muted)', marginTop: '0.2rem' }}>{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grid of Print Controls */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.9rem' }}>
                  <div>
                    <label className="form-label">{isHi ? 'पेपर साइड' : 'Print Sides'}</label>
                    <select
                      className="form-select"
                      value={sides}
                      disabled={colorMode === 'photo'}
                      onChange={(e) => setSides(e.target.value as 'single' | 'double')}
                    >
                      <option value="single">{isHi ? 'सिंगल साइड (1-Sided)' : 'Single-Sided (1-Side)'}</option>
                      <option value="double">{isHi ? 'डबल साइड (Duplex)' : 'Double-Sided (Duplex)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">{isHi ? 'पेपर साइज' : 'Paper Size'}</label>
                    <select
                      className="form-select"
                      value={paperSize}
                      onChange={(e) => setPaperSize(e.target.value as any)}
                    >
                      <option value="A4">A4 Standard</option>
                      <option value="Legal">Legal Size</option>
                      <option value="A3">A3 Large ({qrShopConfig.rates.a3Multiplier}x)</option>
                      <option value="4x6 Photo">4x6 Photo Sheet</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">{isHi ? 'ओरिएंटेशन' : 'Orientation'}</label>
                    <select
                      className="form-select"
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                    >
                      <option value="portrait">{isHi ? 'पोर्ट्रेट (सीधा)' : 'Portrait'}</option>
                      <option value="landscape">{isHi ? 'लैंडस्केप (आड़ा)' : 'Landscape'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">{isHi ? 'कॉपी की संख्या' : 'Number of Copies'}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => setCopies((c) => Math.max(1, c - 1))}
                        className="btn-secondary"
                        style={{ minHeight: '42px', padding: '0 0.75rem' }}
                        aria-label="Decrease copies"
                      >
                        <Minus size={15} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        className="form-input"
                        value={copies}
                        onChange={(e) => setCopies(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                        style={{ textAlign: 'center', fontWeight: 800 }}
                      />
                      <button
                        type="button"
                        onClick={() => setCopies((c) => Math.min(200, c + 1))}
                        className="btn-secondary"
                        style={{ minHeight: '42px', padding: '0 0.75rem' }}
                        aria-label="Increase copies"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Page Range Selector */}
                <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
                  <div>
                    <label className="form-label">{isHi ? 'पेज रेंज' : 'Page Range'}</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setPageRangeMode('all')}
                        style={{
                          flex: 1,
                          padding: '0.55rem',
                          borderRadius: '10px',
                          border: pageRangeMode === 'all' ? '2px solid #075ACB' : '1px solid var(--adcs-border)',
                          background: pageRangeMode === 'all' ? 'var(--adcs-primary-soft)' : 'var(--adcs-surface)',
                          color: 'var(--adcs-text)',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                        }}
                      >
                        {isHi ? `सभी (${totalDetectedPages} पेज)` : `All (${totalDetectedPages} pgs)`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPageRangeMode('custom')}
                        style={{
                          flex: 1,
                          padding: '0.55rem',
                          borderRadius: '10px',
                          border: pageRangeMode === 'custom' ? '2px solid #075ACB' : '1px solid var(--adcs-border)',
                          background: pageRangeMode === 'custom' ? 'var(--adcs-primary-soft)' : 'var(--adcs-surface)',
                          color: 'var(--adcs-text)',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                        }}
                      >
                        {isHi ? 'कस्टम पेज' : 'Custom Range'}
                      </button>
                    </div>
                  </div>

                  {pageRangeMode === 'custom' && (
                    <div>
                      <label className="form-label">{isHi ? 'पेज नंबर लिखें (जैसे 1-3, 5)' : 'Pages (e.g. 1-3, 5)'}</label>
                      <input
                        type="text"
                        className="form-input"
                        value={pageRangeText}
                        onChange={(e) => setPageRangeText(e.target.value)}
                        placeholder="1-2, 4"
                      />
                    </div>
                  )}
                </div>

                {/* Finishing Add-ons & Customer Details */}
                <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                  {[
                    {
                      checked: lamination,
                      onToggle: () => setLamination((v) => !v),
                      label: `${isHi ? 'थर्मल लैमिनेशन' : 'Glossy Lamination'} (+₹${qrShopConfig.rates.lamination}/cp)`,
                    },
                    {
                      checked: spiralBinding,
                      onToggle: () => setSpiralBinding((v) => !v),
                      label: `${isHi ? 'स्पाइरल बाइंडिंग' : 'Spiral Binding'} (+₹${qrShopConfig.rates.spiralBinding}/cp)`,
                    },
                    {
                      checked: priorityQueue,
                      onToggle: () => setPriorityQueue((v) => !v),
                      label: `${isHi ? 'एक्सप्रेस प्रायोरिटी' : 'Express Priority'} (+₹${qrShopConfig.rates.priorityQueue})`,
                    },
                  ].map((addon, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={addon.onToggle}
                      style={{
                        padding: '0.5rem 0.9rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        border: addon.checked ? '1.5px solid #059669' : '1px solid var(--adcs-border)',
                        background: addon.checked ? 'var(--adcs-success-bg)' : 'var(--adcs-surface-subtle)',
                        color: addon.checked ? 'var(--adcs-success)' : 'var(--adcs-text-secondary)',
                      }}
                    >
                      {addon.checked ? '✓ ' : '+ '}
                      {addon.label}
                    </button>
                  ))}
                </div>

                <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
                  <div>
                    <label className="form-label">{isHi ? 'ग्राहक का नाम (वैकल्पिक)' : 'Your Name (for Token Call)'}</label>
                    <input
                      type="text"
                      className="form-input"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={isHi ? 'जैसे: राहुल कुमार' : 'e.g. Rahul Kumar'}
                    />
                  </div>
                  <div>
                    <label className="form-label">{isHi ? 'मोबाइल नंबर (वैकल्पिक)' : 'Mobile Number (Receipt)'}</label>
                    <input
                      type="text"
                      className="form-input"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE BILLING, SCAN QR & AUTO-PRINT PAYMENT GATE */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="glass-3d-shell" style={{ padding: '1.5rem', color: '#FFFFFF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '10px',
                        background: '#F3D477',
                        color: '#061A36',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                      }}
                    >
                      3
                    </span>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: '1.05rem' }}>
                        {isHi ? 'पेमेंट करें व ऑटो-प्रिंट चालू करें' : 'Pay & Auto-Print Instantly'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#7DD3FC' }}>
                        {isHi ? 'प्रिंटर:' : 'Routed Printer:'} {quote.assignedPrinter}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Transparent Price Summary */}
                <div className="glass-3d-panel" style={{ padding: '1rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <span style={{ color: '#CBD5E1' }}>
                      {billablePages} {isHi ? 'पेज' : 'pg'} × {copies} {isHi ? 'कॉपी' : 'cp'} ({colorMode.toUpperCase()} / {sides})
                    </span>
                    <strong>₹{quote.pagesCost}</strong>
                  </div>
                  {quote.addOnsCost > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                      <span style={{ color: '#CBD5E1' }}>{isHi ? 'लैमिनेशन / बाइंडिंग / प्रायोरिटी' : 'Finishing & Priority Add-ons'}</span>
                      <strong>₹{quote.addOnsCost}</strong>
                    </div>
                  )}
                  {quote.discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', color: '#34D399' }}>
                      <span>Coupon Discount ({couponCode.toUpperCase()})</span>
                      <strong>-₹{quote.discountAmount}</strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.55rem', marginBottom: '0.65rem' }}>
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Coupon: PRINT10 / WELCOME20"
                      style={{
                        flex: 1,
                        padding: '0.42rem 0.65rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.28)',
                        background: 'rgba(255,255,255,0.1)',
                        color: '#FFFFFF',
                        fontSize: '0.78rem',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '1px solid rgba(255,255,255,0.18)',
                      paddingTop: '0.6rem',
                    }}
                  >
                    <span style={{ fontWeight: 800, color: '#F3D477' }}>{isHi ? 'कुल देय राशि' : 'Total Payable'}</span>
                    <span style={{ fontSize: '1.65rem', fontWeight: 900, color: '#FFFFFF' }}>₹{quote.totalAmount}</span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '0.45rem', marginBottom: '1rem' }}>
                  {[
                    { id: 'upi' as PayMethod, label: 'UPI / QR Scan', icon: <QrCode size={14} /> },
                    { id: 'wallet' as PayMethod, label: `Wallet (₹${walletBalance})`, icon: <Wallet size={14} /> },
                    { id: 'card' as PayMethod, label: 'Razorpay / Card', icon: <CreditCard size={14} /> },
                    { id: 'counter_cash' as PayMethod, label: isHi ? 'काउंटर कैश' : 'Cash at Counter', icon: <Banknote size={14} /> },
                  ].map((m) => {
                    const selected = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                          padding: '0.52rem 0.6rem',
                          borderRadius: '10px',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          border: selected ? '2px solid #F3D477' : '1px solid rgba(255,255,255,0.22)',
                          background: selected ? 'rgba(243, 212, 119, 0.2)' : 'rgba(255,255,255,0.08)',
                          color: selected ? '#F3D477' : '#E2E8F0',
                        }}
                      >
                        {m.icon}
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* UPI Safe Standee, Mobile/VPA & Optional Dynamic Merchant QR Block */}
                {paymentMethod === 'upi' && (
                  <div style={{ marginBottom: '1rem' }}>
                    <SafeUpiPayBox
                      amount={quote.totalAmount}
                      note={`QRPrint ${qrShopConfig.shopCode}`}
                      darkSurface
                    />

                    <div style={{ marginTop: '0.85rem', textAlign: 'left' }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#CBD5E1', display: 'block', marginBottom: '0.25rem' }}>
                        {isHi ? 'भुगतान के बाद UTR / RRN नंबर डालें (प्रिंट के लिए अनिवार्य):' : 'Enter UPI UTR / Ref No (Mandatory Before Print):'}
                      </label>
                      <input
                        type="text"
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value)}
                        placeholder="e.g. 431890234512"
                        style={{
                          width: '100%',
                          padding: '0.55rem 0.75rem',
                          borderRadius: '10px',
                          border: '1px solid rgba(255,255,255,0.3)',
                          background: 'rgba(255,255,255,0.12)',
                          color: '#FFFFFF',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                        }}
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="glass-3d-panel" style={{ padding: '0.9rem', marginBottom: '1rem', textAlign: 'left' }}>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#CBD5E1', display: 'block', marginBottom: '0.3rem' }}>
                      {isHi ? 'Razorpay / कार्ड ट्रांजैक्शन रेफरेंस ID:' : 'Gateway / Card Transaction Reference ID:'}
                    </label>
                    <input
                      type="text"
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="e.g. pay_ADCS_98123456"
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.3)',
                        background: 'rgba(255,255,255,0.12)',
                        color: '#FFFFFF',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                      }}
                    />
                  </div>
                )}

                {/* Primary Pay & Auto-Print CTAs */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <button
                    type="button"
                    disabled={isSubmittingJob || uploadedFiles.length === 0}
                    onClick={() => handlePayAndPrint(false)}
                    className="glass-3d-btn-gold"
                    style={{ width: '100%', fontSize: '0.94rem' }}
                  >
                    <Printer size={18} />
                    <span>
                      {isSubmittingJob
                        ? isHi
                          ? 'प्रिंट जॉब भेजा जा रहा है...'
                          : 'Dispatching to Cloud Spooler...'
                        : paymentMethod === 'counter_cash'
                        ? isHi
                          ? `₹${quote.totalAmount} काउंटर बुकिंग कन्फर्म करें`
                          : `Submit Counter Print Job (₹${quote.totalAmount})`
                        : isHi
                        ? `₹${quote.totalAmount} सत्यापित कर ऑटो-प्रिंट करें`
                        : `Verify Payment & Auto-Print (₹${quote.totalAmount})`}
                    </span>
                  </button>
                </div>
              </div>

              {/* LIVE JOB CONFIRMATION & AUTO-DELETE PRIVACY SHIELD */}
              {activeJob && (
                <div
                  className="glass-3d-card"
                  style={{
                    padding: '1.35rem',
                    border: '2px solid #10B981',
                    background: 'linear-gradient(145deg, rgba(236, 253, 245, 0.96) 0%, rgba(209, 250, 229, 0.9) 100%)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                    <span className="badge-green">
                      <CheckCircle2 size={14} /> {activeJob.status.replace('_', ' ')}
                    </span>
                    <strong style={{ fontSize: '1.05rem', color: '#065F46' }}>{activeJob.tokenCode}</strong>
                  </div>

                  <div style={{ fontSize: '0.84rem', color: '#064E3B', fontWeight: 700 }}>
                    {activeJob.files.map((f) => f.fileName).join(', ')} • ₹{activeJob.totalAmount}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#047857', marginTop: '0.2rem' }}>
                    Printer: {activeJob.assignedPrinter}
                  </div>

                  {shredCountdown !== null && !activeJob.filesShredded && (
                    <div
                      style={{
                        marginTop: '0.75rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '10px',
                        background: 'rgba(255,255,255,0.85)',
                        border: '1px solid #6EE7B7',
                        fontSize: '0.76rem',
                        color: '#065F46',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <span>
                        🔒 {isHi ? `प्राइवेसी ऑटो-डिलीट ${shredCountdown} सेकंड में...` : `Auto-shredding file in ${shredCountdown}s...`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          shredQrPrintJobFile(activeJob.id);
                          setShredCountdown(null);
                        }}
                        style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '6px',
                          background: '#065F46',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                        }}
                      >
                        Shred Now
                      </button>
                    </div>
                  )}

                  {activeJob.filesShredded && (
                    <div style={{ marginTop: '0.65rem', fontSize: '0.76rem', fontWeight: 800, color: '#047857' }}>
                      ✓ {isHi ? 'प्राइवेसी सुरक्षित: दस्तावेज़ पूर्णतः डिलीट कर दिया गया है।' : 'Privacy Verified: Customer file permanently wiped from server & spooler.'}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
                    <button
                      type="button"
                      disabled={activeJob.filesShredded}
                      onClick={() => executeRealBrowserPrint(activeJob, qrShopConfig)}
                      className="btn-primary"
                      style={{ flex: 1, minHeight: '38px', fontSize: '0.78rem' }}
                    >
                      <Printer size={14} />
                      <span>{isHi ? 'प्रिंट प्रीव्यू खोलें' : 'Print Document Now'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintJobReceipt(activeJob)}
                      className="btn-secondary"
                      style={{ flex: 1, minHeight: '38px', fontSize: '0.78rem' }}
                    >
                      <Download size={14} />
                      <span>{isHi ? 'GST रसीद' : 'GST Receipt'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: SHOP COUNTER QR STANDEE, PRINTER AGENT & LIVE QUEUE       */}
        {/* ================================================================ */}
        {activeTab === 'operator' && !canAccessOperatorTab && (
          <div className="glass-3d-shell" style={{ padding: '2.5rem 1.75rem', color: '#FFFFFF', textAlign: 'center', maxWidth: '640px', margin: '0 auto', width: '100%' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '16px', background: 'rgba(243, 212, 119, 0.18)', border: '1.5px solid #F3D477', color: '#F3D477', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Lock size={28} />
            </div>
            <span className="badge-gold" style={{ marginBottom: '0.65rem' }}>
              🔐 OPERATOR LOGIN REQUIRED • CYBER CAFÉ PRINT CONSOLE
            </span>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.5rem' }}>
              {isHi ? 'काउंटर QR पोस्टर, प्रिंटर एजेंट व लाइव ऑर्डर क्यू सुरक्षित हैं' : 'Counter QR Agent, Rates & Live Customer Queue Are Login-Protected'}
            </h2>
            <p style={{ fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.6, marginBottom: '1.35rem' }}>
              {isHi
                ? 'प्रिंट ऑर्डर्स, ग्राहक फ़ाइलें, शॉप UPI सेटिंग्स और अप्रूवल कंट्रोल्स केवल Cyber Café Operator, VLE या Super Admin लॉगिन के बाद ही दिखते हैं।'
                : 'To protect customer documents, shop UPI settings, and manual approval controls, sign in with Cyber Café Operator, VLE, or Admin credentials.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setRequestedAuthPanel('cafe_operator');
                setIsAuthModalOpen(true);
              }}
              className="glass-3d-btn-gold"
            >
              <Lock size={16} />
              <span>{isHi ? 'ऑपरेटर लॉगिन करें (Unlock Agent)' : 'Sign In as Cyber Café Operator / Admin'}</span>
            </button>
          </div>
        )}

        {activeTab === 'operator' && canAccessOperatorTab && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Top Operator KPI Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
              {[
                { label: isHi ? 'आज का QR प्रिंट रेवेन्यू' : 'Today QR Print Revenue', value: `₹${todayRevenue.toLocaleString('en-IN')}`, color: '#059669' },
                { label: isHi ? 'कुल प्रिंटेड पेज' : 'Total Pages Printed', value: String(totalPagesPrinted), color: '#075ACB' },
                { label: isHi ? 'कुल QR जॉब्स' : 'Total QR Orders', value: String(qrPrintJobs.length), color: '#7C3AED' },
                { label: isHi ? 'अप्रूवल पेंडिंग' : 'Awaiting Approval', value: String(pendingApprovalCount), color: '#D97706' },
              ].map((kpi, idx) => (
                <div key={idx} className="glass-3d-card" style={{ padding: '1.15rem 1.35rem' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--adcs-muted)' }}>{kpi.label}</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 900, color: kpi.color, marginTop: '0.2rem' }}>{kpi.value}</div>
                </div>
              ))}
            </div>

            {/* Counter QR Standee + Agent Settings */}
            <div className="qrp-two-col">
              {/* Left: Scannable Counter QR Standee */}
              <div className="glass-3d-shell" style={{ padding: '1.75rem', color: '#FFFFFF', textAlign: 'center' }}>
                <span className="badge-gold" style={{ marginBottom: '0.75rem' }}>
                  COUNTER QR STANDEE • {qrShopConfig.shopCode}
                </span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.4rem' }}>
                  {qrShopConfig.shopName}
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '1.1rem' }}>
                  {isHi
                    ? 'यह QR कोड अपने काउंटर पर लगाएं — ग्राहक स्कैन करके सीधे प्रिंट भेजेंगे।'
                    : 'Display this QR code on your shop desk. Customers scan to upload, pay & auto-print.'}
                </p>

                <ScannableQRImage
                  value={customerScanUrl}
                  size={210}
                  label={`${qrShopConfig.shopName} Scan QR`}
                  caption={customerScanUrl}
                />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'center', marginTop: '1.15rem' }}>
                  <button
                    type="button"
                    onClick={() => printCounterQRStandee(qrShopConfig, customerScanUrl)}
                    className="glass-3d-btn-gold"
                    style={{ fontSize: '0.82rem' }}
                  >
                    <Printer size={15} />
                    <span>{isHi ? 'A4 काउंटर पोस्टर प्रिंट करें' : 'Print A4 Counter Poster'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(customerScanUrl, 'shopUrl', 'Customer Scan Link')}
                    className="glass-3d-btn-primary"
                    style={{ fontSize: '0.82rem' }}
                  >
                    {copiedKey === 'shopUrl' ? <Check size={15} /> : <Copy size={15} />}
                    <span>{isHi ? 'स्कैन लिंक कॉपी करें' : 'Copy Customer Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('customer')}
                    style={{
                      padding: '0.6rem 1rem',
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.3)',
                      background: 'rgba(255,255,255,0.12)',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <ExternalLink size={14} />
                    <span>{isHi ? 'ग्राहक व्यू खोलें' : 'Test Customer Scan View'}</span>
                  </button>
                </div>
              </div>

              {/* Right: Windows Print Agent, Multi-Printer & Shop Rates */}
              <div className="glass-3d-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sliders size={19} color="#075ACB" />
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 900, margin: 0 }}>
                    {isHi ? 'प्रिंटर एजेंट व शॉप सेटिंग्स' : 'Print Agent, Automation & Rate Config'}
                  </h3>
                </div>

                {/* Automation Toggles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {[
                    {
                      label: isHi ? 'पेमेंट होते ही ऑटो-प्रिंट (Auto-Print)' : 'Instant Auto-Print on Payment',
                      val: qrShopConfig.autoPrintEnabled,
                      toggle: () => updateQrShopConfig({ autoPrintEnabled: !qrShopConfig.autoPrintEnabled }),
                    },
                    {
                      label: isHi ? 'प्रिंट से पहले काउंटर अप्रूवल मांगें' : 'Require Counter Staff Approval First',
                      val: qrShopConfig.requireCounterApproval,
                      toggle: () => updateQrShopConfig({ requireCounterApproval: !qrShopConfig.requireCounterApproval }),
                    },
                    {
                      label: isHi ? 'प्रिंट के बाद फ़ाइल ऑटो-डिलीट (Privacy)' : 'Auto-Delete Files After Print (Zero Retention)',
                      val: qrShopConfig.autoDeleteAfterPrint,
                      toggle: () => updateQrShopConfig({ autoDeleteAfterPrint: !qrShopConfig.autoDeleteAfterPrint }),
                    },
                    {
                      label: isHi ? 'साउंडबॉक्स वॉइस अलर्ट (हिंदी/EN)' : 'Soundbox Voice Alert on Payment',
                      val: qrShopConfig.soundboxAlertsEnabled,
                      toggle: () => updateQrShopConfig({ soundboxAlertsEnabled: !qrShopConfig.soundboxAlertsEnabled }),
                    },
                  ].map((item, i) => (
                    <label
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.6rem 0.8rem',
                        borderRadius: '10px',
                        background: 'var(--adcs-surface-subtle)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{item.label}</span>
                      <input type="checkbox" checked={item.val} onChange={item.toggle} style={{ width: '18px', height: '18px' }} />
                    </label>
                  ))}
                </div>

                {/* Shop VPA, Franchise Code & Quick Rates */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Franchise / Shop Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={qrShopConfig.shopCode}
                      onChange={(e) => updateQrShopConfig({ shopCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Shop UPI VPA</label>
                    <input
                      type="text"
                      className="form-input"
                      value={qrShopConfig.upiVpa}
                      onChange={(e) => updateQrShopConfig({ upiVpa: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>B/W Rate (₹/pg)</label>
                    <input
                      type="number"
                      min={1}
                      className="form-input"
                      value={qrShopConfig.rates.bwSingle}
                      onChange={(e) => updateQrShopConfig({ rates: { ...qrShopConfig.rates, bwSingle: Math.max(1, Number(e.target.value) || 1) } })}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Color Rate (₹/pg)</label>
                    <input
                      type="number"
                      min={1}
                      className="form-input"
                      value={qrShopConfig.rates.colorSingle}
                      onChange={(e) => updateQrShopConfig({ rates: { ...qrShopConfig.rates, colorSingle: Math.max(1, Number(e.target.value) || 1) } })}
                    />
                  </div>
                </div>

                {/* All-India Franchise 1-Click Auto-Print Software Download */}
                <div style={{
                  padding: '0.95rem',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, rgba(6, 26, 54, 0.96) 0%, rgba(7, 90, 203, 0.9) 100%)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(243, 212, 119, 0.45)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
                    <span className="badge-gold" style={{ fontSize: '0.68rem' }}>
                      ALL-INDIA FRANCHISE PC AUTO-PRINT SOFTWARE
                    </span>
                    <span className={bridgeStatus.connected ? 'badge-green' : 'badge-pill'} style={{ fontSize: '0.68rem' }}>
                      {bridgeStatus.connected ? `ONLINE • ${bridgeStatus.shopCode || qrShopConfig.shopCode}` : 'Not Installed / Offline'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#E2E8F0', lineHeight: 1.5, marginBottom: '0.7rem' }}>
                    {isHi
                      ? `फ़्रैंचाइज़ी (${qrShopConfig.shopCode}) के Windows PC पर बस एक बार यह ऐप डाउनलोड करके चलाएँ — Epson, HP, Canon या कोई भी Windows प्रिंटर अपने-आप जुड़कर बिना क्लिक ऑटो-प्रिंट करेगा।`
                      : `Any Franchise across India can download & double-click this lightweight installer on their shop Windows PC — auto-connects HP, Epson, Canon, Brother or Default Windows printer for zero-click cloud auto-printing.`}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        triggerFranchiseAgentDownload(qrShopConfig, shopOrigin, 'windows');
                        showToast(
                          isHi ? 'Windows इंस्टॉलर डाउनलोड शुरू' : 'Downloading Windows Auto-Print Installer',
                          `ADCS-AutoPrint-Installer-${qrShopConfig.shopCode}.cmd`,
                          'success'
                        );
                      }}
                      className="glass-3d-btn-gold"
                      style={{ fontSize: '0.78rem', padding: '0.55rem 0.95rem' }}
                    >
                      <Download size={15} />
                      <span>{isHi ? 'Windows Auto-Print डाउनलोड (.cmd)' : 'Download Windows Installer (.cmd)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerFranchiseAgentDownload(qrShopConfig, shopOrigin, 'script')}
                      className="glass-3d-btn-primary"
                      style={{ fontSize: '0.76rem', padding: '0.5rem 0.85rem' }}
                    >
                      <Download size={14} />
                      <span>Agent (.mjs)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerFranchiseAgentDownload(qrShopConfig, shopOrigin, 'mac')}
                      className="glass-3d-btn-primary"
                      style={{ fontSize: '0.76rem', padding: '0.5rem 0.85rem' }}
                    >
                      <Download size={14} />
                      <span>Mac / Linux (.sh)</span>
                    </button>
                  </div>
                </div>

                {/* Connected Multi-Printer Routing Status */}
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--adcs-text)', marginBottom: '0.45rem' }}>
                    {isHi ? 'कनेक्टेड मल्टी-प्रिंटर राउटिंग' : 'Connected Multi-Printer Assignment'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {qrShopConfig.printers.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '10px',
                          border: '1px solid var(--adcs-border)',
                          fontSize: '0.76rem',
                          gap: '0.5rem',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800 }}>{p.name}</div>
                          <div style={{ color: 'var(--adcs-muted)' }}>{p.paperTray} • Toner {p.tonerLevel}%</div>
                        </div>
                        <span className="badge-green">{p.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live QR Print Queue Table / Cards */}
            <div className="glass-3d-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 900, margin: 0 }}>
                    {isHi ? 'लाइव QR प्रिंट ऑर्डर मैनेजर' : 'Live QR Cloud Print Queue & Order Manager'}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--adcs-muted)' }}>
                    {isHi ? '1-क्लिक प्रिंट, री-प्रिंट व फाइल श्रेडिंग' : '1-click approve, print, reprint, and privacy shred controls'}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {[
                    { id: 'all' as const, label: 'All' },
                    { id: 'active' as const, label: 'Auto-Printing' },
                    { id: 'approval' as const, label: `Approval (${pendingApprovalCount})` },
                    { id: 'completed' as const, label: 'Printed / Shredded' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setQueueFilter(f.id)}
                      className={queueFilter === f.id ? 'btn-primary' : 'btn-secondary'}
                      style={{ minHeight: '34px', padding: '0.35rem 0.8rem', fontSize: '0.76rem' }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {filteredOperatorJobs.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--adcs-muted)' }}>
                    {isHi ? 'इस फ़िल्टर में कोई प्रिंट ऑर्डर नहीं है।' : 'No print orders in this filter yet.'}
                  </div>
                ) : (
                  filteredOperatorJobs.map((job) => (
                    <div
                      key={job.id}
                      style={{
                        padding: '1rem 1.15rem',
                        borderRadius: '16px',
                        border: '1px solid var(--adcs-border)',
                        background: 'var(--adcs-surface-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1rem',
                      }}
                    >
                      <div style={{ minWidth: '240px', flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.98rem', color: '#075ACB' }}>{job.tokenCode}</strong>
                          <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>{job.customerName}</span>
                          <span
                            className={
                              job.status === 'PRINTED' || job.status === 'SHREDDED'
                                ? 'badge-green'
                                : job.status === 'AWAITING_APPROVAL'
                                ? 'badge-amber'
                                : 'badge-blue'
                            }
                          >
                            {job.status}
                          </span>
                          {job.reprintCount > 0 && <span className="badge-gold">Reprints: {job.reprintCount}</span>}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--adcs-muted)', marginTop: '0.25rem' }}>
                          {job.files.map((f) => f.fileName).join(', ')} • {job.billablePagesPerCopy}p × {job.copies}cp • {job.colorMode.toUpperCase()} ({job.sides}) • {job.assignedPrinter}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--adcs-muted)', marginTop: '0.15rem' }}>
                          {new Date(job.createdAt).toLocaleString('en-IN')} • {job.paymentMethod.toUpperCase()} {job.utrNumber ? `• UTR: ${job.utrNumber}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                        <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--adcs-text)', marginRight: '0.35rem' }}>
                          ₹{job.totalAmount}
                        </div>

                        {job.status === 'AWAITING_APPROVAL' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateQrPrintJobStatus(job.id, { status: 'PRINTED', paymentStatus: 'PAID' });
                              executeRealBrowserPrint(job, qrShopConfig);
                              showToast('Approved & Printed', `${job.tokenCode} released to ${job.assignedPrinter}`, 'success');
                            }}
                            className="btn-gold"
                            style={{ minHeight: '36px', padding: '0.4rem 0.8rem', fontSize: '0.76rem' }}
                          >
                            <CheckCircle2 size={14} />
                            <span>Approve & Print</span>
                          </button>
                        )}

                        {!job.filesShredded && (
                          <button
                            type="button"
                            onClick={() => {
                              executeRealBrowserPrint(job, qrShopConfig);
                              updateQrPrintJobStatus(job.id, { status: 'PRINTED', incrementReprint: job.status === 'PRINTED' });
                            }}
                            className="btn-primary"
                            style={{ minHeight: '36px', padding: '0.4rem 0.8rem', fontSize: '0.76rem' }}
                          >
                            <Printer size={14} />
                            <span>{job.status === 'PRINTED' ? '1-Click Reprint' : 'Print Now'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handlePrintJobReceipt(job)}
                          className="btn-secondary"
                          style={{ minHeight: '36px', padding: '0.4rem 0.75rem', fontSize: '0.76rem' }}
                        >
                          <Download size={14} />
                          <span>Bill</span>
                        </button>

                        {!job.filesShredded && (
                          <button
                            type="button"
                            onClick={() => {
                              shredQrPrintJobFile(job.id);
                              showToast('File Shredded', `Documents for ${job.tokenCode} permanently deleted.`, 'info');
                            }}
                            style={{
                              minHeight: '36px',
                              padding: '0.4rem 0.75rem',
                              borderRadius: '8px',
                              background: '#FEF2F2',
                              border: '1px solid #FECACA',
                              color: '#B91C1C',
                              fontWeight: 700,
                              fontSize: '0.76rem',
                            }}
                          >
                            <Lock size={13} /> Shred
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: ALL UPDATED SERVICES & QR SE PRINT SOFTWARE PLANS         */}
        {/* ================================================================ */}
        {activeTab === 'services_plans' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* QR se PRINT Software Plans */}
            <div className="glass-3d-shell" style={{ padding: '2rem', color: '#FFFFFF' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <span className="badge-gold" style={{ marginBottom: '0.45rem' }}>
                    {isHi ? 'साइबर कैफ़े ऑटो-प्रिंट लाइसेंस' : 'CYBER CAFE AUTO-PRINT PLANS • 0% COMMISSION'}
                  </span>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#FFFFFF', margin: 0 }}>
                    {isHi ? 'QR se PRINT सॉफ्टवेयर प्लान्स' : 'QR se PRINT Cloud Licensing Tiers'}
                  </h2>
                </div>
                <span className="badge-green">Active Plan: {activeLicensePlan}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.1rem' }}>
                {[
                  {
                    name: 'FREE DEMO',
                    price: '₹0',
                    period: 'Trial Mode',
                    features: ['Full Scan-Upload-Pay-Print Flow', '1 Counter QR Standee', 'Zero Commission UPI'],
                  },
                  {
                    name: 'MONTHLY PRO',
                    price: '₹349',
                    period: '/ month',
                    features: ['Unlimited Auto-Prints', 'Multi-Printer B&W/Color Routing', 'Soundbox Voice Alerts'],
                  },
                  {
                    name: 'ANNUAL PRO',
                    price: '₹999',
                    period: '/ year',
                    features: ['Priority Cloud Spooler', 'Auto-Delete Privacy Timer', 'Double-Entry GST Reports'],
                    popular: true,
                  },
                  {
                    name: 'LIFETIME KENDRA',
                    price: '₹1,599',
                    period: 'One-Time',
                    features: ['Lifetime Windows & Web Agent', 'All 16 ADCS Services Sync', 'VIP Support & Updates'],
                  },
                ].map((plan) => {
                  const isCurrent = activeLicensePlan === plan.name;
                  return (
                    <div
                      key={plan.name}
                      className="glass-3d-panel"
                      style={{
                        padding: '1.35rem',
                        border: plan.popular ? '2px solid #F3D477' : '1px solid rgba(255,255,255,0.22)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '1rem',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 900, fontSize: '0.82rem', color: '#F3D477' }}>{plan.name}</span>
                          {plan.popular && <span className="badge-gold">BEST VALUE</span>}
                        </div>
                        <div style={{ fontSize: '1.9rem', fontWeight: 900, marginTop: '0.4rem' }}>
                          {plan.price}{' '}
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#CBD5E1' }}>{plan.period}</span>
                        </div>
                        <ul style={{ marginTop: '0.85rem', paddingLeft: '1.1rem', fontSize: '0.78rem', color: '#E2E8F0', lineHeight: 1.7 }}>
                          {plan.features.map((feat) => (
                            <li key={feat}>{feat}</li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveLicensePlan(plan.name);
                          try {
                            localStorage.setItem('adcs_qrp_license_plan', plan.name);
                          } catch {}
                          showToast('Plan Activated', `${plan.name} enabled for ${qrShopConfig.shopCode}`, 'success');
                        }}
                        className={plan.popular ? 'glass-3d-btn-gold' : 'glass-3d-btn-primary'}
                        style={{ width: '100%', minHeight: '38px', fontSize: '0.8rem' }}
                      >
                        {isCurrent ? '✓ Active Plan' : `Activate ${plan.name}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All Integrated Cyber Cafe, Govt & Digital Services */}
            <div className="glass-3d-card" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 900, margin: 0 }}>
                    {isHi ? 'सभी एकीकृत साइबर कैफ़े, सरकारी व डिजिटल सेवाएँ' : 'All Updated Cyber Café, Citizen & Digital Services'}
                  </h2>
                  <div style={{ fontSize: '0.82rem', color: 'var(--adcs-muted)' }}>
                    {isHi ? 'किसी भी सेवा पर क्लिक करें और तुरंत ऑनलाइन आवेदन + प्रिंट प्राप्त करें' : 'Click any service to launch the assisted application, payment & print workflow'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => navigate('/cyber-cafe')} className="btn-secondary">
                    Cyber Café Station
                  </button>
                  <button type="button" onClick={() => navigate('/services')} className="btn-primary">
                    Full 16-Sector Catalog <ArrowRight size={15} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: '1rem' }}>
                {highlightedServices.map((srv) => (
                  <div
                    key={srv.id}
                    onClick={() => openApplyModal(srv)}
                    className="glass-3d-card glass-3d-interactive"
                    style={{ padding: '1.15rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span className="badge-blue" style={{ textTransform: 'uppercase' }}>{srv.category}</span>
                        <strong style={{ color: '#075ACB', fontSize: '0.94rem' }}>
                          {srv.basePrice > 0 ? `₹${srv.basePrice}` : 'Instant'}
                        </strong>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--adcs-text)' }}>
                        {isHi && srv.titleHi ? srv.titleHi : srv.title}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--adcs-muted)', marginTop: '0.3rem', lineHeight: 1.45 }}>
                        {isHi && srv.descriptionHi ? srv.descriptionHi : srv.description}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', fontWeight: 800, color: '#075ACB' }}>
                      <span>{isHi ? 'ऑनलाइन आवेदन / प्रिंट करें' : 'Launch Workflow'}</span>
                      <ArrowRight size={14} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

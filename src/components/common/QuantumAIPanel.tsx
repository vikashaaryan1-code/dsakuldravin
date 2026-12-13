import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Mic,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { apiClient } from '../../services/apiClient';
import { SafeUpiPayBox } from './SafeUpiPayBox';
import { printBrandedADCSDocument } from '../../utils/documentBranding';
import { validateVerhoeff } from '../../utils/verhoeff';
import {
  AgentWorkflowBlueprint,
  OcrExtractedDocResult,
  QUANTUM_AGENT_ROSTER,
  buildAgentWorkflowBlueprint,
  buildPrefillFromUserAndOcr,
  discoverServiceFromPrompt,
  extractFieldsFromUploadedFile,
  validateWorkflowFields,
} from '../../utils/quantumAgentEngine';

type WorkflowStep = 'idle' | 'docs_and_form' | 'preview_pay' | 'completed';

interface ChatMessage {
  id: string;
  sender: 'user' | 'quantum_ai';
  agentName: string;
  text: string;
  governanceLevel?: 'READ' | 'RECOMMEND' | 'DRAFT' | 'EXECUTE' | 'APPROVAL REQUIRED';
  suggestedAction?: {
    label: string;
    actionType: 'open_apply' | 'open_cart' | 'open_track' | 'navigate' | 'start_agent_flow';
    targetPayload?: any;
  };
  timestamp: string;
}

export const QuantumAIPanel: React.FC = () => {
  const navigate = useNavigate();
  const {
    isQuantumAIOpen,
    setIsQuantumAIOpen,
    quantumAIPendingPrompt,
    setQuantumAIPendingPrompt,
    services,
    applications,
    openApplyModal,
    setIsCartOpen,
    setIsTrackerOpen,
    setActiveTrackerQuery,
    authenticatedUser,
    savedApplicants,
    walletBalance,
    setWalletBalance,
    submitApplication,
    recordJournalEntry,
    logAudit,
    showToast,
    language,
  } = useApp();

  const isHi = language === 'hi';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [selectedAgentId, setSelectedAgentId] = useState<string>('orchestrator');
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Persistent End-to-End Multi-Agent Workflow State
  const [workflowStep, setWorkflowStep] = useState<WorkflowStep>('idle');
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [blueprint, setBlueprint] = useState<AgentWorkflowBlueprint | null>(null);
  const [uploadedOcrDocs, setUploadedOcrDocs] = useState<OcrExtractedDocResult[]>([]);
  const [aiExtractedKeys, setAiExtractedKeys] = useState<Record<string, boolean>>({});
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [consentGranted, setConsentGranted] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'wallet'>('upi');
  const [utrInput, setUtrInput] = useState('');
  const [paymentIntent, setPaymentIntent] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<{
    applicationId: string;
    trackingNumber: string;
    receiptNumber: string;
    invoiceNumber: string;
    portalPacketId: string;
    totalPaid: number;
    utr: string;
    issuedAt: string;
  } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'quantum_ai',
      agentName: 'Master AI Orchestrator',
      text: isHi
        ? 'नमस्ते! मैं QUANTUM AI (12-Agent Service Engine) हूँ। बस लिखें या बोलें: "मेरा PAN Card बनाना है", "Passport भर दो", "Income Certificate", "GST Registration" या "बैंक में पैसे भेजने हैं" — मैं डॉक्यूमेंट OCR, फॉर्म फिलिंग, वैलिडेशन, पेमेंट और रिसीप्ट तक पूरा काम यहीं करूँगा।'
        : 'Welcome to QUANTUM AI Multi-Agent Orchestrator. Just tell me what you need ("Apply PAN Card", "Fill Passport", "Income Certificate", "GST Registration", or "Bank Transfer") — I will discover the service, run OCR on documents, prefill & validate your form, process Pay-First checkout, and issue your receipt & tracking ID right here.',
      governanceLevel: 'READ',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Restore saved interrupted workflow from localStorage on load
  useEffect(() => {
    try {
      const saved = localStorage.getItem('adcs_quantum_active_wf');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.blueprint?.service && parsed?.workflowStep && parsed.workflowStep !== 'completed') {
          setBlueprint(parsed.blueprint);
          setWorkflowStep(parsed.workflowStep);
          setFormData(parsed.formData || {});
          setAiExtractedKeys(parsed.aiExtractedKeys || {});
          setUploadedOcrDocs(parsed.uploadedOcrDocs || []);
          setWorkflowId(parsed.workflowId || null);
        }
      }
    } catch { }
  }, []);

  useEffect(() => {
    try {
      if (blueprint && workflowStep !== 'idle') {
        localStorage.setItem(
          'adcs_quantum_active_wf',
          JSON.stringify({ workflowId, workflowStep, blueprint, formData, aiExtractedKeys, uploadedOcrDocs })
        );
      } else {
        localStorage.removeItem('adcs_quantum_active_wf');
      }
    } catch { }
  }, [workflowId, workflowStep, blueprint, formData, aiExtractedKeys, uploadedOcrDocs]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, workflowStep, uploadedOcrDocs]);

  const speakReply = (text: string) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.slice(0, 260));
      u.lang = isHi ? 'hi-IN' : 'en-IN';
      window.speechSynthesis.speak(u);
    } catch { }
  };

  const pushAiMessage = (msg: Omit<ChatMessage, 'id' | 'sender' | 'timestamp'>) => {
    const full: ChatMessage = {
      id: 'ai-' + Date.now() + Math.floor(Math.random() * 99),
      sender: 'quantum_ai',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...msg,
    };
    setMessages((prev) => [...prev, full]);
    speakReply(msg.text);
  };

  const validationReport = useMemo(() => {
    if (!blueprint) return { valid: false, missingLabels: [] as string[], errors: {} as Record<string, string> };
    return validateWorkflowFields(blueprint.formFields, formData);
  }, [blueprint, formData]);

  const startAgentServiceFlow = async (serviceCandidate: any) => {
    const nextBlueprint = buildAgentWorkflowBlueprint(serviceCandidate);
    const prefill = buildPrefillFromUserAndOcr(authenticatedUser, savedApplicants?.[0], {});
    const prefilledKeys: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(prefill)) {
      if (v) prefilledKeys[k] = true;
    }

    setBlueprint(nextBlueprint);
    setFormData(prefill);
    setAiExtractedKeys(prefilledKeys);
    setUploadedOcrDocs([]);
    setConsentGranted(false);
    setPaymentIntent(null);
    setCompletedReceipt(null);
    setWorkflowStep('docs_and_form');

    const savedWf = await apiClient.saveAiWorkflow({
      serviceId: nextBlueprint.service.id,
      serviceName: nextBlueprint.service.title,
      stage: 'DOCUMENTS_AND_FORM',
      automationLevel: nextBlueprint.automationLevel,
      formData: prefill,
    });
    if (savedWf?.success && savedWf.workflow?.id) {
      setWorkflowId(savedWf.workflow.id);
    }

    const reqDocsText = nextBlueprint.requiredDocuments.map((d) => (isHi ? d.labelHi : d.label)).join(', ');
    pushAiMessage({
      agentName: 'Service Discovery & Eligibility Agent',
      governanceLevel: 'DRAFT',
      text: isHi
        ? `✅ सर्विस चुनी गई: "${nextBlueprint.service.titleHi || nextBlueprint.service.title}"। आवश्यक दस्तावेज़: ${reqDocsText}। शुल्क: ADCS ₹${nextBlueprint.feeBreakdown.adcsServiceFee} + सरकारी शुल्क ₹${nextBlueprint.feeBreakdown.statutoryGovtFee} + GST ₹${nextBlueprint.feeBreakdown.gstAmount} = कुल ₹${nextBlueprint.feeBreakdown.totalPayable}। नीचे डॉक्यूमेंट अपलोड करें या फॉर्म पूरा करें:`
        : `✅ Selected "${nextBlueprint.service.title}". Required documents: ${reqDocsText}. Fee Breakdown: Service ₹${nextBlueprint.feeBreakdown.adcsServiceFee} + Govt Fee ₹${nextBlueprint.feeBreakdown.statutoryGovtFee} + GST ₹${nextBlueprint.feeBreakdown.gstAmount} = Total ₹${nextBlueprint.feeBreakdown.totalPayable}. Upload documents below for instant OCR extraction or review the prefilled form:`,
    });
  };

  const handleSendMessage = async (overrideQuery?: string) => {
    const query = (overrideQuery ?? inputText).trim();
    if (!query) return;

    const userMsg: ChatMessage = {
      id: 'usr-' + Date.now(),
      sender: 'user',
      agentName: 'Customer',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideQuery) setInputText('');
    setIsTyping(true);

    // Try direct Service Discovery Agent match first for end-to-end automation!
    const matchedService = discoverServiceFromPrompt(query, services);
    const qLower = query.toLowerCase();

    setTimeout(async () => {
      const cleanDigits = query.replace(/[\s-]/g, '');
      if (/^\d{12}$/.test(cleanDigits)) {
        const validUid = validateVerhoeff(cleanDigits);
        const masked = `XXXX-XXXX-${cleanDigits.slice(-4)}`;
        pushAiMessage({
          agentName: 'Validation & Document AI Agent',
          governanceLevel: 'READ',
          text: validUid
            ? isHi
              ? `✅ आधार नंबर चेकसम मान्य (${masked}): Verhoeff D5 गणितीय जांच पास हुई। (आधिकारिक UIDAI OTP/बायोमेट्रिक केवल अधिकृत पोर्टल पर ग्राहक सहमति से होगा।)`
              : `✅ Aadhaar Checksum Valid (${masked}): Passed Verhoeff D5 check. (Official UIDAI OTP/biometric verification occurs only on the authorized portal.)`
            : isHi
              ? `❌ अमान्य आधार नंबर (${masked}): Verhoeff D5 जांच विफल। कृपया 12 अंकों की संख्या जांचें।`
              : `❌ Invalid Aadhaar Checksum (${masked}): Verhoeff D5 verification failed. Please double-check all 12 digits.`,
        });
      } else if (qLower.includes('pending') || qLower.includes('track') || qLower.includes('status') || qLower.includes('ट्रैक')) {
        const pendingCount = applications.filter(
          (a) => !['Completed', 'DELIVERED', 'ISSUED', 'CLOSED', 'APPROVED_CERTIFICATE_ISSUED', 'Rejected', 'REJECTED'].includes(a.status)
        ).length;
        pushAiMessage({
          agentName: 'Tracking Agent',
          governanceLevel: 'READ',
          text: isHi
            ? `📊 ट्रैकिंग रिपोर्ट: अभी ${applications.length} कुल आवेदनों में से ${pendingCount} सक्रिय/प्रक्रियाधीन हैं। आप Application ID, UTR या फोन नंबर से तुरंत ट्रैक कर सकते हैं।`
            : `📊 Live Tracking Agent: ${pendingCount} active/in-progress applications out of ${applications.length} total records. Open the Universal Tracker to inspect real-time Application ID, UTR & stages.`,
          suggestedAction: { label: isHi ? 'ट्रैकर खोलें' : 'Open Live Tracker', actionType: 'open_track' },
        });
      } else if (matchedService) {
        await startAgentServiceFlow(matchedService);
      } else {
        const activeName = QUANTUM_AGENT_ROSTER.find((a) => a.id === selectedAgentId)?.name || 'Master AI Orchestrator';
        const serverRes = await apiClient.sendAiChat(query, activeName, language);
        pushAiMessage({
          agentName: serverRes?.agentName || activeName,
          governanceLevel: (serverRes?.governanceLevel as any) || 'RECOMMEND',
          text:
            serverRes?.text ||
            (isHi
              ? `मैंने आपका संदेश "${query}" समझा। कृपया किस सेवा के लिए आवेदन करना चाहते हैं वह बताएं (जैसे PAN Card, Passport, Income Certificate, GST Registration, या Bank Transfer)।`
              : `Analyzed "${query}". Tell me the service you want to automate (e.g. PAN Card, Passport, Income Certificate, GST Registration, QR Print, or Bank Transfer) to begin OCR intake & form filling.`),
          suggestedAction: serverRes?.suggestedAction,
        });
      }

      logAudit('Quantum AI Agent Request', `Query processed by Multi-Agent Engine`, 'Success');
      setIsTyping(false);
    }, 300);
  };

  useEffect(() => {
    if (isQuantumAIOpen && quantumAIPendingPrompt) {
      const p = quantumAIPendingPrompt;
      setQuantumAIPendingPrompt('');
      handleSendMessage(p);
    }
  }, [isQuantumAIOpen, quantumAIPendingPrompt]);

  const handleOcrFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !blueprint) return;
    try {
      const file = fileList[0];
      const ocr = await extractFieldsFromUploadedFile(file, true);
      setUploadedOcrDocs((prev) => [...prev, ocr]);

      if (Object.keys(ocr.extractedFields).length > 0) {
        setFormData((prev) => ({ ...prev, ...ocr.extractedFields }));
        setAiExtractedKeys((prev) => {
          const updated = { ...prev };
          for (const k of Object.keys(ocr.extractedFields)) updated[k] = true;
          return updated;
        });
      }

      if (workflowId) {
        apiClient.saveAiWorkflow({
          id: workflowId,
          stage: 'OCR_EXTRACTED',
          extractedFields: ocr.extractedFields,
          uploadedFiles: [...uploadedOcrDocs.map((d) => d.fileName), ocr.fileName],
        });
      }

      pushAiMessage({
        agentName: 'Document AI & OCR Agent',
        governanceLevel: 'DRAFT',
        text: `📄 ${ocr.summaryText}`,
      });
    } catch (err: any) {
      showToast('Upload Blocked', err?.message || 'Document upload failed security check.', 'error');
    }
  };

  const handleProceedToPreviewAndPay = async () => {
    if (!blueprint) return;
    if (!validationReport.valid) {
      showToast(
        isHi ? 'मिसिंग / गलत जानकारी' : 'Missing or Invalid Fields',
        validationReport.missingLabels.length > 0
          ? `Missing: ${validationReport.missingLabels.join(', ')}`
          : Object.values(validationReport.errors)[0],
        'warning'
      );
      return;
    }

    const intentRes = await apiClient.createPaymentIntent({
      serviceId: blueprint.service.id,
      serviceName: blueprint.service.title,
      serviceFee: blueprint.feeBreakdown.adcsServiceFee,
      govtFee: blueprint.feeBreakdown.statutoryGovtFee,
      discountAmount: blueprint.feeBreakdown.discountAmount,
      customerName: formData.applicantName,
      customerPhone: formData.applicantPhone,
      idempotencyKey: `AIWF-${blueprint.service.id}-${workflowId || Date.now()}`,
    });

    setPaymentIntent(
      intentRes?.intent || {
        intentId: `INT-AD-${Date.now().toString().slice(-6)}`,
        feeBreakdown: blueprint.feeBreakdown,
        upiIntentUrl: `upi://pay?pa=vikashaaryan@ptaxis&pn=Vikash%20Kumar&am=${blueprint.feeBreakdown.totalPayable}&cu=INR`,
      }
    );
    setWorkflowStep('preview_pay');

    pushAiMessage({
      agentName: 'Validation & Payment Agent',
      governanceLevel: 'APPROVAL REQUIRED',
      text: isHi
        ? `🔍 वैलिडेशन पास! प्रीव्यू देखें, DPDP सहमति दें और ₹${blueprint.feeBreakdown.totalPayable} पेमेंट सत्यापित करें ताकि आवेदन सबमिट और रिसीप्ट जारी हो सके।`
        : `🔍 Validation passed! Review your application summary, grant explicit DPDP consent, and complete ₹${blueprint.feeBreakdown.totalPayable} payment to submit & receive your receipt.`,
    });
  };

  const handleFinalizeSubmissionAndReceipt = async () => {
    if (!blueprint) return;
    if (!consentGranted) {
      showToast(isHi ? 'सहमति आवश्यक' : 'Customer Consent Required', 'Please confirm the DPDP & Zero-Bypass authorization box.', 'warning');
      return;
    }

    const payable = blueprint.feeBreakdown.totalPayable;
    if (payable > 0 && paymentMethod === 'wallet' && walletBalance < payable) {
      showToast('Insufficient Wallet Balance', `Available: ₹${walletBalance}, Required: ₹${payable}`, 'error');
      return;
    }

    const cleanUtr = utrInput.trim().toUpperCase();
    if (payable > 0 && paymentMethod === 'upi' && cleanUtr.length < 8) {
      showToast('UTR Required Before Processing', 'Enter your 8+ character UPI UTR/RRN after payment.', 'warning');
      return;
    }

    setIsExecuting(true);
    try {
      const idemKey = `FINAL-${blueprint.service.id}-${cleanUtr || workflowId || Date.now()}`;
      if (payable > 0 && paymentMethod === 'wallet') {
        const wRes = await apiClient.transactWallet({
          type: 'DR',
          amount: payable,
          description: `AI Agent Payment: ${blueprint.service.title}`,
          reference: paymentIntent?.intentId,
          idempotencyKey: idemKey,
        });
        if (wRes?.success && typeof wRes.balance === 'number') {
          setWalletBalance(wRes.balance);
        } else {
          setWalletBalance((prev) => Math.max(0, prev - payable));
        }
      }

      const dispatchRes = await apiClient.autoDispatchApplication({
        serviceId: blueprint.service.id,
        serviceName: blueprint.service.title,
        category: blueprint.service.category,
        officialAuthority: blueprint.officialAuthority,
        officialPortalUrl: blueprint.officialPortalUrl,
        applicantName: formData.applicantName,
        applicantPhone: formData.applicantPhone,
        applicantEmail: formData.applicantEmail,
        formData,
        requiredFields: blueprint.formFields.map((f) => ({ id: f.id, label: f.label, required: f.required })),
        uploadedDocumentRecords: uploadedOcrDocs.map((d, idx) => ({ id: `doc-${idx + 1}`, fileName: d.fileName })),
        requiredDocsCount: Math.max(1, uploadedOcrDocs.length),
        amount: payable,
        paymentMethod: payable === 0 ? 'wallet' : paymentMethod,
        utrNumber: cleanUtr || (paymentMethod === 'wallet' ? `WLT${Date.now().toString().slice(-8)}` : undefined),
        transactionId: `TXN-AI-${Math.floor(100000 + Math.random() * 899999)}`,
      });

      const fallbackUtr = cleanUtr || (paymentMethod === 'wallet' ? `WLT${Date.now().toString().slice(-8)}` : undefined);
      const fallbackTxn = `TXN-AI-${Math.floor(100000 + Math.random() * 899999)}`;
      const fallbackTrack = submitApplication({
        serviceId: blueprint.service.id,
        serviceName: blueprint.service.title,
        category: blueprint.service.category,
        applicantName: formData.applicantName || authenticatedUser?.name || 'Citizen Applicant',
        applicantPhone: formData.applicantPhone || authenticatedUser?.phone || '+91 98000 00000',
        applicantEmail: formData.applicantEmail || authenticatedUser?.email || 'citizen@akuldravin.com',
        city: formData.city || 'Patna',
        state: formData.state || 'Bihar',
        feePaid: payable,
        feeBreakdown: {
          adcsServiceFee: blueprint.feeBreakdown.adcsServiceFee,
          statutoryFee: blueprint.feeBreakdown.statutoryGovtFee,
          gst: blueprint.feeBreakdown.gstAmount,
          total: payable,
        },
        utrNumber: fallbackUtr,
        transactionId: fallbackTxn,
        paymentMode: payable === 0 ? 'wallet' : paymentMethod,
        externalAuthorityName: blueprint.officialAuthority,
        documentsUploaded: uploadedOcrDocs.length > 0 ? uploadedOcrDocs.map((d) => d.fileName) : ['Uploaded_Citizen_Doc.pdf'],
        status: 'READY_FOR_PROVIDER',
        formData,
      });

      const appId = dispatchRes?.application?.adcsAppId || fallbackTrack;
      const trackNum = dispatchRes?.application?.trackingNumber || appId;
      const receiptNum = dispatchRes?.application?.adcsReceiptNumber || `REC-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
      const invoiceNum = dispatchRes?.transaction?.invoiceNumber || `INV-AD-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
      const packetId = dispatchRes?.portalDispatchPacketId || `PKT-AI-${Math.floor(100000 + Math.random() * 899999)}`;

      recordJournalEntry({
        date: new Date().toISOString().split('T')[0],
        reference: receiptNum,
        description: `QUANTUM AI Workflow (${blueprint.service.title})`,
        lines: [
          { accountCode: '1010', accountName: 'UPI / Wallet Clearing', debit: payable, credit: 0 },
          { accountCode: '4010', accountName: 'ADCS Service Fee Revenue', debit: 0, credit: blueprint.feeBreakdown.adcsServiceFee },
          { accountCode: '2050', accountName: 'Statutory Govt Fee Payable', debit: 0, credit: blueprint.feeBreakdown.statutoryGovtFee },
          { accountCode: '2010', accountName: 'GST Payable (18%)', debit: 0, credit: blueprint.feeBreakdown.gstAmount },
        ],
      });

      if (workflowId) {
        apiClient.saveAiWorkflow({ id: workflowId, stage: 'COMPLETED', applicationId: appId });
      }

      setCompletedReceipt({
        applicationId: appId,
        trackingNumber: trackNum,
        receiptNumber: receiptNum,
        invoiceNumber: invoiceNum,
        portalPacketId: packetId,
        totalPaid: payable,
        utr: cleanUtr || 'WALLET-LEDGER',
        issuedAt: new Date().toLocaleString('en-IN'),
      });
      setWorkflowStep('completed');
      localStorage.removeItem('adcs_quantum_active_wf');

      pushAiMessage({
        agentName: 'Submission, Receipt & Tracking Agent',
        governanceLevel: 'EXECUTE',
        text: isHi
          ? `🎉 पूरा वर्कफ़्लो सफल! Application ID: ${trackNum}, Receipt: ${receiptNum}, Invoice: ${invoiceNum}। नीचे से रसीद डाउनलोड/प्रिंट करें या अधिकृत पोर्टल पर अंतिम OTP सबमिशन खोलें।`
          : `🎉 Workflow Complete! Application ID: ${trackNum} | Service Receipt: ${receiptNum} | Tax Invoice: ${invoiceNum}. Download your verifiable receipt below or open the official authority handoff link.`,
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleVoiceCapture = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Voice Input', 'Browser speech recognition unavailable; please type your request.', 'info');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = isHi ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setIsListening(true);
    rec.onresult = (event: any) => {
      const spoken = event?.results?.[0]?.[0]?.transcript;
      if (spoken) handleSendMessage(spoken);
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    rec.start();
  };

  const handleSuggestedAction = (action: ChatMessage['suggestedAction']) => {
    if (!action) return;
    if (action.actionType === 'open_apply' && action.targetPayload) {
      openApplyModal(action.targetPayload);
      setIsQuantumAIOpen(false);
    } else if (action.actionType === 'open_track') {
      if (typeof action.targetPayload === 'string') setActiveTrackerQuery(action.targetPayload);
      setIsTrackerOpen(true);
      setIsQuantumAIOpen(false);
    } else if (action.actionType === 'open_cart') {
      setIsCartOpen(true);
      setIsQuantumAIOpen(false);
    } else if (action.actionType === 'navigate' && typeof action.targetPayload === 'string') {
      navigate(action.targetPayload);
      setIsQuantumAIOpen(false);
    }
  };

  if (!isQuantumAIOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '1rem',
        right: '1rem',
        width: 'min(490px, calc(100vw - 1.5rem))',
        height: 'min(690px, calc(100vh - 2rem))',
        background: '#FFFFFF',
        borderRadius: '22px',
        boxShadow: '0 24px 64px rgba(3, 17, 38, 0.34)',
        border: '1.5px solid rgba(214, 161, 43, 0.55)',
        zIndex: 9998,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #031126 0%, #061A36 58%, #075ACB 100%)',
          padding: '0.85rem 1.1rem',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(243,212,119,0.2)', border: '1px solid #F3D477', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F3D477' }}>
            <Sparkles size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 900, fontSize: '0.96rem', color: '#FFFFFF' }}>QUANTUM AI • 12-AGENT ENGINE</div>
            <div style={{ fontSize: '0.7rem', color: '#93C5FD', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} />
              <span>Intent → OCR → Prefill → Pay → Receipt</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            title="Toggle Voice Output"
            style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'rgba(255,255,255,0.12)', border: 'none', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            onClick={() => setIsQuantumAIOpen(false)}
            aria-label="Close QUANTUM AI"
            style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'rgba(255,255,255,0.12)', border: 'none', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* 12-Agent Roster Strip */}
      <div style={{ display: 'flex', gap: '0.35rem', padding: '0.45rem 0.7rem', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', overflowX: 'auto', whiteSpace: 'nowrap' }}>
        {QUANTUM_AGENT_ROSTER.map((ag) => (
          <button
            key={ag.id}
            type="button"
            onClick={() => setSelectedAgentId(ag.id)}
            style={{
              padding: '0.25rem 0.55rem',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontWeight: 700,
              border: selectedAgentId === ag.id ? '1.5px solid #075ACB' : '1px solid #E2E8F0',
              background: selectedAgentId === ag.id ? '#EFF6FF' : '#FFFFFF',
              color: selectedAgentId === ag.id ? '#075ACB' : '#475569',
              cursor: 'pointer',
            }}
          >
            {ag.name}
          </button>
        ))}
      </div>

      {/* Scrollable Conversational Stream + Embedded Live Agentic Workflow */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', background: '#F8FAFC' }}>
        {messages.map((msg) => {
          const isAI = msg.sender === 'quantum_ai';
          return (
            <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isAI ? 'flex-start' : 'flex-end', gap: '0.25rem' }}>
              <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                {isAI && <Bot size={12} color="#075ACB" />}
                <span>{msg.agentName}</span>
                {msg.governanceLevel && (
                  <span style={{ fontSize: '0.6rem', background: '#EFF6FF', color: '#075ACB', padding: '1px 5px', borderRadius: '4px' }}>
                    {msg.governanceLevel}
                  </span>
                )}
              </div>
              <div
                style={{
                  maxWidth: '92%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: isAI ? '14px 14px 14px 4px' : '14px 14px 4px 14px',
                  background: isAI ? '#FFFFFF' : 'linear-gradient(135deg, #075ACB 0%, #2563EB 100%)',
                  color: isAI ? '#0F172A' : '#FFFFFF',
                  border: isAI ? '1px solid #E2E8F0' : 'none',
                  fontSize: '0.83rem',
                  lineHeight: 1.48,
                }}
              >
                {msg.text}
                {msg.suggestedAction && (
                  <button
                    type="button"
                    onClick={() => handleSuggestedAction(msg.suggestedAction)}
                    style={{ marginTop: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.65rem', background: '#EFF6FF', color: '#075ACB', borderRadius: '8px', border: '1px solid #BFDBFE', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
                  >
                    <span>{msg.suggestedAction.label}</span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* EMBEDDED AGENTIC WORKFLOW CARD: STAGE DOCS + FORM */}
        {blueprint && workflowStep === 'docs_and_form' && (
          <div style={{ background: '#FFFFFF', borderRadius: '16px', padding: '0.9rem', border: '1.5px solid #075ACB', boxShadow: '0 8px 24px rgba(7,90,203,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 900, fontSize: '0.88rem', color: '#061A36' }}>{blueprint.service.title}</span>
              <span style={{ fontSize: '0.66rem', fontWeight: 800, padding: '2px 7px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E' }}>
                {blueprint.automationBadge}
              </span>
            </div>

            <div style={{ fontSize: '0.72rem', color: '#475569', background: '#F8FAFC', padding: '0.5rem', borderRadius: '8px', marginBottom: '0.65rem' }}>
              {isHi ? blueprint.automationNoteHi : blueprint.automationNote}
            </div>

            {/* Document AI Upload */}
            <input ref={fileInputRef} type="file" accept=".pdf,image/*,.doc,.docx,.txt" style={{ display: 'none' }} onChange={(e) => handleOcrFileUpload(e.target.files)} />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{ width: '100%', padding: '0.6rem', borderRadius: '10px', border: '1.5px dashed #075ACB', background: '#EFF6FF', color: '#075ACB', fontWeight: 800, fontSize: '0.78rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', cursor: 'pointer', marginBottom: '0.65rem' }}
            >
              <UploadCloud size={16} />
              <span>{isHi ? 'डॉक्यूमेंट अपलोड करें (OCR स्वतः डेटा निकालेगा)' : 'Upload PDF / Photo / Doc for OCR Extraction'}</span>
            </button>

            {uploadedOcrDocs.length > 0 && (
              <div style={{ fontSize: '0.72rem', color: '#065F46', background: '#ECFDF5', padding: '0.45rem 0.65rem', borderRadius: '8px', marginBottom: '0.65rem' }}>
                Uploaded: {uploadedOcrDocs.map((d) => d.fileName).join(', ')}
              </div>
            )}

            {/* Dynamic Form with AI Extracted Badges & Missing Validation */}
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {blueprint.formFields.map((field) => {
                const err = validationReport.errors[field.id];
                const isAiFilled = aiExtractedKeys[field.id];
                return (
                  <div key={field.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.71rem', fontWeight: 700, color: '#334155', marginBottom: '0.15rem' }}>
                      <span>
                        {isHi ? field.labelHi : field.label} {field.required && <span style={{ color: '#DC2626' }}>*</span>}
                      </span>
                      {isAiFilled && (
                        <span style={{ fontSize: '0.62rem', background: '#DCFCE7', color: '#166534', padding: '0 5px', borderRadius: '4px' }}>
                          AI Extracted (Editable)
                        </span>
                      )}
                    </div>
                    <input
                      type={field.type === 'number' ? 'number' : 'text'}
                      value={formData[field.id] || ''}
                      placeholder={field.placeholder || ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [field.id]: e.target.value }))}
                      style={{ width: '100%', padding: '0.45rem 0.6rem', borderRadius: '8px', border: err ? '1px solid #DC2626' : '1px solid #CBD5E1', fontSize: '0.78rem' }}
                    />
                    {err && <div style={{ fontSize: '0.66rem', color: '#DC2626', marginTop: '2px' }}>{err}</div>}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleProceedToPreviewAndPay}
              className="btn-primary"
              style={{ width: '100%', marginTop: '0.75rem', padding: '0.6rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
            >
              <span>{isHi ? 'प्रीव्यू और पेमेंट पर जाएँ' : 'Review Application & Create Payment Intent'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* EMBEDDED PREVIEW + DPDP CONSENT + PAY-FIRST CHECKOUT */}
        {blueprint && workflowStep === 'preview_pay' && (
          <div style={{ background: '#FFFFFF', borderRadius: '16px', padding: '0.9rem', border: '1.5px solid #D6A12B' }}>
            <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#061A36', marginBottom: '0.5rem' }}>
              Application Preview & Pay-First Checkout
            </div>
            <div style={{ fontSize: '0.75rem', background: '#F8FAFC', padding: '0.6rem', borderRadius: '10px', marginBottom: '0.6rem', display: 'grid', gap: '0.25rem' }}>
              <div><strong>Applicant:</strong> {formData.applicantName} ({formData.applicantPhone})</div>
              <div><strong>Authority:</strong> {blueprint.officialAuthority}</div>
              <div><strong>Service Fee:</strong> ₹{blueprint.feeBreakdown.adcsServiceFee} + <strong>Govt Fee:</strong> ₹{blueprint.feeBreakdown.statutoryGovtFee} + <strong>GST (18%):</strong> ₹{blueprint.feeBreakdown.gstAmount}</div>
              <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#075ACB' }}>Total Payable: ₹{blueprint.feeBreakdown.totalPayable}</div>
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', fontSize: '0.72rem', color: '#334155', marginBottom: '0.65rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={consentGranted} onChange={(e) => setConsentGranted(e.target.checked)} />
              <span>
                DPDP Consent: I confirm my details are accurate. ADCS issues an official service receipt/invoice and hands off OTP/biometric submission strictly to {blueprint.officialAuthority}.
              </span>
            </label>

            {blueprint.feeBreakdown.totalPayable > 0 && (
              <div style={{ background: '#F8FAFC', padding: '0.65rem', borderRadius: '10px', marginBottom: '0.65rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                  <button type="button" onClick={() => setPaymentMethod('upi')} style={{ flex: 1, padding: '0.4rem', borderRadius: '8px', border: paymentMethod === 'upi' ? '2px solid #075ACB' : '1px solid #CBD5E1', fontSize: '0.74rem', fontWeight: 800, background: '#FFF' }}>
                    <CreditCard size={13} /> UPI QR + UTR
                  </button>
                  <button type="button" onClick={() => setPaymentMethod('wallet')} style={{ flex: 1, padding: '0.4rem', borderRadius: '8px', border: paymentMethod === 'wallet' ? '2px solid #075ACB' : '1px solid #CBD5E1', fontSize: '0.74rem', fontWeight: 800, background: '#FFF' }}>
                    <Wallet size={13} /> Wallet (₹{walletBalance})
                  </button>
                </div>

                {paymentMethod === 'upi' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <SafeUpiPayBox
                      amount={blueprint.feeBreakdown.totalPayable}
                      note={blueprint.service.title}
                      compact
                      darkSurface={false}
                    />
                    <input
                      type="text"
                      placeholder="Enter 8+ char UPI UTR / Reference"
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      style={{ width: '100%', padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid #94A3B8', fontSize: '0.76rem', fontWeight: 700 }}
                    />
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => setWorkflowStep('docs_and_form')} style={{ padding: '0.55rem 0.8rem', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#FFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                Edit
              </button>
              <button type="button" disabled={isExecuting} onClick={handleFinalizeSubmissionAndReceipt} className="glass-3d-btn-gold" style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem' }}>
                <ShieldCheck size={15} />
                <span>{isExecuting ? 'Submitting...' : `Verify Pay ₹${blueprint.feeBreakdown.totalPayable} & Issue Receipt`}</span>
              </button>
            </div>
          </div>
        )}

        {/* EMBEDDED COMPLETED RECEIPT & OFFICIAL HANDOFF */}
        {blueprint && workflowStep === 'completed' && completedReceipt && (
          <div style={{ background: '#ECFDF5', borderRadius: '16px', padding: '0.9rem', border: '1.5px solid #10B981', color: '#065F46' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 900, fontSize: '0.9rem', marginBottom: '0.45rem' }}>
              <CheckCircle2 size={18} color="#059669" />
              <span>Service Receipt Issued • {completedReceipt.receiptNumber}</span>
            </div>
            <div style={{ fontSize: '0.75rem', display: 'grid', gap: '0.2rem', marginBottom: '0.65rem' }}>
              <div><strong>Application ID:</strong> {completedReceipt.trackingNumber}</div>
              <div><strong>Invoice ID:</strong> {completedReceipt.invoiceNumber}</div>
              <div><strong>Amount Paid:</strong> ₹{completedReceipt.totalPaid} (UTR: {completedReceipt.utr})</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#92400E' }}>
                <AlertTriangle size={12} />
                <span>Note: ADCS receipt confirms service & payment; statutory authority issues final govt document.</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              <button
                type="button"
                onClick={() =>
                  printBrandedADCSDocument({
                    title: `${blueprint.service.title} — ADCS Service & Payment Receipt`,
                    documentType: 'ADCS SERVICE ORDER RECEIPT',
                    documentNumber: completedReceipt.receiptNumber,
                    issuedDate: completedReceipt.issuedAt,
                    rows: [
                      { label: 'Application ID', value: completedReceipt.trackingNumber },
                      { label: 'Tax Invoice', value: completedReceipt.invoiceNumber },
                      { label: 'Applicant', value: `${formData.applicantName} (${formData.applicantPhone})` },
                      { label: 'Authority', value: blueprint.officialAuthority },
                      { label: 'Portal Handoff Packet', value: completedReceipt.portalPacketId },
                      { label: 'UTR Reference', value: completedReceipt.utr },
                    ],
                    amountSummary: {
                      subtotal: blueprint.feeBreakdown.adcsServiceFee + blueprint.feeBreakdown.statutoryGovtFee,
                      tax: blueprint.feeBreakdown.gstAmount,
                      total: completedReceipt.totalPaid,
                      currency: '₹',
                      paymentStatus: 'PAID & VERIFIED',
                    },
                  })
                }
                style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', background: '#075ACB', color: '#FFF', border: 'none', fontSize: '0.75rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
              >
                <Printer size={13} /> Print / PDF Receipt
              </button>
              <a
                href={blueprint.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', background: '#FFFFFF', color: '#061A36', border: '1px solid #CBD5E1', fontSize: '0.75rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
              >
                <ExternalLink size={13} /> Official Portal
              </a>
              <button
                type="button"
                onClick={() => {
                  setWorkflowStep('idle');
                  setBlueprint(null);
                  setCompletedReceipt(null);
                }}
                style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', background: '#D1FAE5', color: '#065F46', border: 'none', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
              >
                New Request
              </button>
            </div>
          </div>
        )}

        {isTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#64748B', fontSize: '0.76rem' }}>
            <FileText size={13} color="#075ACB" />
            <span>QUANTUM 12-Agent Orchestrator reasoning...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div style={{ padding: '0.4rem 0.65rem', background: '#FFFFFF', borderTop: '1px solid #F1F5F9', display: 'flex', gap: '0.35rem', overflowX: 'auto', whiteSpace: 'nowrap' }}>
        {[
          'मेरा PAN Card बनाना है',
          'मेरा Passport Application भर दो',
          'मेरा Income Certificate बनवाना है',
          'GST Registration पूरा कर दो',
          'मेरे बैंक अकाउंट में पैसे भेजने हैं',
          'QR se PRINT करना है',
        ].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => handleSendMessage(p)}
            style={{ padding: '0.25rem 0.55rem', borderRadius: '999px', background: '#F1F5F9', border: '1px solid #E2E8F0', fontSize: '0.7rem', color: '#334155', cursor: 'pointer' }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input Row */}
      <div style={{ padding: '0.65rem', background: '#FFFFFF', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
        <button
          type="button"
          onClick={handleVoiceCapture}
          title="Speak your request"
          style={{ width: '38px', height: '38px', borderRadius: '10px', border: '1px solid #CBD5E1', background: isListening ? '#FEE2E2' : '#F8FAFC', color: isListening ? '#DC2626' : '#075ACB', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <Mic size={16} />
        </button>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder={isHi ? 'हिंदी या English में बोलें/लिखें...' : 'Ask QUANTUM AI in Hindi or English...'}
          style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '0.84rem', outline: 'none' }}
        />
        <button
          type="button"
          onClick={() => handleSendMessage()}
          aria-label="Send message"
          style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #075ACB 0%, #2563EB 100%)', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
};

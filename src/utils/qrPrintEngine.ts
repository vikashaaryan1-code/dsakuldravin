import { QRPrintFileItem, QRPrintJob, QRPrintShopConfig } from '../types';

/**
 * Formats byte sizes into human-readable labels.
 */
export function formatFileBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  const units = ['Bytes', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

/**
 * Parses a custom page range string (e.g. "1-3, 5, 8-10") into unique valid page count.
 */
export function countPagesInRange(rangeText: string, maxPages: number): number {
  const safeMax = Math.max(1, maxPages);
  const cleaned = (rangeText || '').trim();
  if (!cleaned) return safeMax;

  const selected = new Set<number>();
  const parts = cleaned.split(',');

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [startRaw, endRaw] = trimmed.split('-').map((s) => parseInt(s.trim(), 10));
      if (!Number.isNaN(startRaw) && !Number.isNaN(endRaw)) {
        const start = Math.max(1, Math.min(startRaw, endRaw));
        const end = Math.min(safeMax, Math.max(startRaw, endRaw));
        for (let p = start; p <= end; p += 1) {
          selected.add(p);
        }
      }
    } else {
      const single = parseInt(trimmed, 10);
      if (!Number.isNaN(single) && single >= 1 && single <= safeMax) {
        selected.add(single);
      }
    }
  }

  return selected.size > 0 ? selected.size : safeMax;
}

/**
 * Inspects an uploaded File object to extract preview data and approximate PDF page count.
 */
export async function inspectUploadedPrintFile(file: File): Promise<QRPrintFileItem> {
  const id = `qfile-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const mimeType = file.type || 'application/octet-stream';
  const isImage = mimeType.startsWith('image/');
  const isPdf = mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isText = mimeType.startsWith('text/') || file.name.toLowerCase().endsWith('.txt');

  let detectedPages = 1;
  let previewDataUrl: string | undefined;
  let textPreview: string | undefined;

  try {
    if (isPdf) {
      const buffer = await file.slice(0, Math.min(file.size, 2 * 1024 * 1024)).arrayBuffer();
      const text = new TextDecoder('latin1').decode(buffer);
      const matches = text.match(/\/Type\s*\/Page[^s]/g);
      if (matches && matches.length > 0) {
        detectedPages = Math.min(500, matches.length);
      }
    } else if (isText) {
      const txt = await file.slice(0, 12000).text();
      textPreview = txt.slice(0, 2500);
      detectedPages = Math.max(1, Math.ceil(txt.length / 1800));
    }

    // Read DataURL for images and lightweight PDFs (< 1.5 MB) for live print preview
    if (isImage || (isPdf && file.size <= 1500000)) {
      previewDataUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(file);
      });
    }
  } catch {
    // Graceful fallback if browser blocks slice/read
  }

  return {
    id,
    fileName: file.name,
    fileSizeBytes: file.size,
    mimeType,
    detectedPages,
    previewDataUrl,
    textPreview,
    shredded: false,
  };
}

export interface PrintQuoteResult {
  unitRatePerPage: number;
  pagesCost: number;
  addOnsCost: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  assignedPrinter: string;
}

/**
 * Computes transparent print pricing and routes to the best matching shop printer.
 */
export function calculateQRPrintQuote(params: {
  shop: QRPrintShopConfig;
  colorMode: 'bw' | 'color' | 'photo';
  sides: 'single' | 'double';
  paperSize: 'A4' | 'A3' | 'Legal' | '4x6 Photo';
  billablePages: number;
  copies: number;
  lamination: boolean;
  spiralBinding: boolean;
  priorityQueue: boolean;
  couponCode?: string;
}): PrintQuoteResult {
  const {
    shop,
    colorMode,
    sides,
    paperSize,
    billablePages,
    copies,
    lamination,
    spiralBinding,
    priorityQueue,
    couponCode,
  } = params;

  let baseRate = shop.rates.bwSingle;
  if (colorMode === 'photo' || paperSize === '4x6 Photo') {
    baseRate = shop.rates.photo4x6;
  } else if (colorMode === 'color') {
    baseRate = sides === 'double' ? Math.round(shop.rates.colorDuplex / 2) : shop.rates.colorSingle;
  } else {
    baseRate = sides === 'double' ? Math.round((shop.rates.bwDuplex / 2) * 10) / 10 : shop.rates.bwSingle;
  }

  if (paperSize === 'A3') {
    baseRate = Math.round(baseRate * shop.rates.a3Multiplier);
  } else if (paperSize === 'Legal') {
    baseRate = Math.round(baseRate * 1.25);
  }

  const totalPages = Math.max(1, billablePages) * Math.max(1, copies);
  const pagesCost = Math.max(1, Math.round(baseRate * totalPages));

  let addOnsCost = 0;
  if (lamination) addOnsCost += shop.rates.lamination * Math.max(1, copies);
  if (spiralBinding) addOnsCost += shop.rates.spiralBinding * Math.max(1, copies);
  if (priorityQueue) addOnsCost += shop.rates.priorityQueue;

  const subtotal = pagesCost + addOnsCost;
  const code = (couponCode || '').trim().toUpperCase();
  let discountAmount = 0;
  if (code === 'PRINT10' || code === 'DIGITALINDIA') {
    discountAmount = Math.round(subtotal * 0.1);
  } else if (code === 'WELCOME20') {
    discountAmount = Math.min(Math.max(0, subtotal - 5), 20);
  } else if (code === 'PAYTM50' || code === 'ADCS50') {
    discountAmount = Math.min(Math.max(0, subtotal - 5), 50);
  }

  const totalAmount = Math.max(1, subtotal - discountAmount);

  // Smart 2-Printer Hardware Auto-Routing: HP (Black & White) vs Epson (Color / Photo)
  const printers = shop.printers || [];
  const hpBwPrinter =
    printers.find((p) => p.role === 'bw') ||
    printers.find((p) => /\bhp\b/i.test(p.name)) ||
    { name: 'HP LaserJet (Black & White Printer)' };
  const epsonColorPrinter =
    printers.find((p) => p.role === 'color') ||
    printers.find((p) => /epson/i.test(p.name)) ||
    { name: 'Epson EcoTank (Color & Photo Printer)' };

  const isColorOutput = colorMode === 'color' || colorMode === 'photo' || paperSize === '4x6 Photo';
  const matchedPrinter = isColorOutput ? epsonColorPrinter.name : hpBwPrinter.name;

  return {
    unitRatePerPage: baseRate,
    pagesCost,
    addOnsCost,
    subtotal,
    discountAmount,
    totalAmount,
    assignedPrinter: matchedPrinter,
  };
}

export interface AutoDispatchPrintResult {
  dispatchedVia: 'local-bridge' | 'browser-spooler';
  printerUsed: string;
  message: string;
}

/**
 * Checks whether the optional Windows/OS Local Print Bridge (scripts/local_print_bridge.mjs) is online.
 */
export async function checkLocalPrintBridgeStatus(): Promise<{
  connected: boolean;
  shopCode?: string;
  hpPrinter?: string;
  epsonPrinter?: string;
  installedPrinters?: string[];
}> {
  if (typeof fetch === 'undefined') return { connected: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 750);
    const res = await fetch('http://127.0.0.1:7744/health', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { connected: false };
    const data = await res.json();
    return {
      connected: Boolean(data?.ok),
      shopCode: data?.shopCode,
      hpPrinter: data?.detectedPrinters?.hp,
      epsonPrinter: data?.detectedPrinters?.epson,
      installedPrinters: Array.isArray(data?.installedPrinters) ? data.installedPrinters : [],
    };
  } catch {
    return { connected: false };
  }
}

/**
 * Triggers 1-click download of the All-India Franchise Auto-Print Agent Installer
 * configured for the active Shop / Franchise Code and Cloud Origin.
 */
export function triggerFranchiseAgentDownload(
  shop: QRPrintShopConfig,
  cloudOrigin: string,
  osType: 'windows' | 'mac' | 'script' = 'windows'
): void {
  if (typeof window === 'undefined') return;
  const bwPrinter = shop.printers.find((p) => p.role === 'bw')?.name || 'HP';
  const colorPrinter = shop.printers.find((p) => p.role === 'color')?.name || 'Epson';
  const url = `${cloudOrigin.replace(/\/+$/, '')}/api/qr-print/agent/download?shopCode=${encodeURIComponent(
    shop.shopCode
  )}&os=${encodeURIComponent(osType)}&bwPrinter=${encodeURIComponent(bwPrinter)}&colorPrinter=${encodeURIComponent(colorPrinter)}`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download =
    osType === 'windows'
      ? `ADCS-AutoPrint-Installer-${shop.shopCode}.cmd`
      : osType === 'mac'
      ? `ADCS-AutoPrint-${shop.shopCode}.sh`
      : `adcs-print-agent-${shop.shopCode}.mjs`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

/**
 * Automatically dispatches a paid QR se PRINT job directly to the local HP (B&W) / Epson (Color)
 * Windows print bridge if active, with automatic seamless fallback to browser system print dialog.
 */
export async function dispatchToLocalOrBrowserPrinter(
  job: QRPrintJob,
  shop: QRPrintShopConfig
): Promise<AutoDispatchPrintResult> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1100);
    const res = await fetch('http://127.0.0.1:7744/print', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        jobId: job.id,
        tokenCode: job.tokenCode,
        colorMode: job.colorMode,
        paperSize: job.paperSize,
        sides: job.sides,
        copies: job.copies,
        assignedPrinter: job.assignedPrinter,
        customerName: job.customerName,
        files: job.files.map((f) => ({
          fileName: f.fileName,
          mimeType: f.mimeType,
          detectedPages: f.detectedPages,
          textPreview: f.textPreview,
          previewDataUrl: f.previewDataUrl,
        })),
      }),
    });
    clearTimeout(timer);
    if (res.ok) {
      const payload = await res.json();
      if (payload?.success) {
        return {
          dispatchedVia: 'local-bridge',
          printerUsed: payload.printerUsed || job.assignedPrinter,
          message: `Dispatched directly to OS printer: ${payload.printerUsed || job.assignedPrinter}`,
        };
      }
    }
  } catch {
    // Local print bridge not running on client device; fall through to browser system printer dialog
  }

  executeRealBrowserPrint(job, shop);
  return {
    dispatchedVia: 'browser-spooler',
    printerUsed: job.assignedPrinter,
    message: `Opened system print spooler targeting ${job.assignedPrinter}`,
  };
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Opens a dedicated print-ready job sheet containing the uploaded document previews
 * (images/text) plus the official ADCS QR se PRINT counter slip and triggers browser print.
 */
export function executeRealBrowserPrint(job: QRPrintJob, shop: QRPrintShopConfig): boolean {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank', 'width=900,height=780');
  if (!win) {
    window.print();
    return false;
  }

  const filesBody = job.files
    .map((f, idx) => {
      if (f.previewDataUrl && f.mimeType.startsWith('image/')) {
        return `
          <div class="doc-page">
            <div class="doc-caption">File ${idx + 1}: ${escapeHtml(f.fileName)} (${job.copies}x • ${job.colorMode.toUpperCase()} • ${job.paperSize})</div>
            <img src="${f.previewDataUrl}" alt="${escapeHtml(f.fileName)}" style="max-width:100%;max-height:240mm;object-fit:contain;display:block;margin:0 auto;${job.colorMode === 'bw' ? 'filter:grayscale(100%);' : ''}" />
          </div>`;
      }
      if (f.textPreview) {
        return `
          <div class="doc-page">
            <div class="doc-caption">File ${idx + 1}: ${escapeHtml(f.fileName)}</div>
            <pre style="white-space:pre-wrap;font-family:monospace;font-size:12px;line-height:1.5;border:1px solid #DCE4EF;padding:14px;border-radius:8px;">${escapeHtml(f.textPreview)}</pre>
          </div>`;
      }
      return `
        <div class="doc-page">
          <div class="doc-caption">File ${idx + 1}: ${escapeHtml(f.fileName)}</div>
          <div style="padding:18px;border:1.5px dashed #075ACB;border-radius:10px;background:#F8FAFC;">
            <strong>Queued Cloud Document Ready on Spooler</strong><br/>
            <span>File: ${escapeHtml(f.fileName)} • Size: ${formatFileBytes(f.fileSizeBytes)} • Pages: ${f.detectedPages}</span><br/>
            <span>Settings: ${job.colorMode.toUpperCase()} | ${job.sides.toUpperCase()} | ${job.paperSize} | ${job.orientation.toUpperCase()} | Range: ${escapeHtml(job.pageRangeText)}</span>
          </div>
        </div>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>QR se PRINT • ${escapeHtml(job.tokenCode)} (${escapeHtml(job.customerName)})</title>
  <style>
    @page { size: ${job.paperSize === '4x6 Photo' ? '4in 6in' : job.paperSize} ${job.orientation}; margin: 10mm; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif; color: #061A36; margin: 0; padding: 18px; background: #FFFFFF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #061A36; padding-bottom:10px; margin-bottom:14px; }
    .badge { background:#061A36; color:#F3D477; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:800; }
    .meta-grid { display:grid; grid-template-columns: repeat(3, 1fr); gap:8px; margin-bottom:14px; font-size:12px; }
    .meta-box { border:1px solid #DCE4EF; border-radius:8px; padding:8px 10px; background:#F8FAFC; }
    .doc-page { page-break-inside: avoid; margin-top: 14px; }
    .doc-caption { font-size:11px; font-weight:700; color:#55677D; margin-bottom:6px; }
    @media print { .no-print { display:none !important; } body { padding:0; } }
  </style>
</head>
<body>
  <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding:10px 14px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;">
    <span style="font-size:13px;font-weight:700;color:#061A36;">QR se PRINT Spooler • Token ${escapeHtml(job.tokenCode)} • Printer: ${escapeHtml(job.assignedPrinter)}</span>
    <div style="display:flex;gap:8px;">
      <button onclick="window.print()" style="padding:8px 16px;background:#075ACB;color:#FFF;border:none;border-radius:8px;font-weight:800;cursor:pointer;">Print Now</button>
      <button onclick="window.close()" style="padding:8px 14px;background:#FFF;color:#061A36;border:1px solid #C2D0E3;border-radius:8px;font-weight:700;cursor:pointer;">Close</button>
    </div>
  </div>

  <div class="header">
    <div>
      <div style="font-size:17px;font-weight:900;color:#061A36;">${escapeHtml(shop.shopName)}</div>
      <div style="font-size:11px;color:#55677D;">QR se PRINT Auto-Print Slip • Token: <strong>${escapeHtml(job.tokenCode)}</strong> • Job: ${escapeHtml(job.id)}</div>
    </div>
    <span class="badge">${escapeHtml(job.paymentStatus)} • ₹${job.totalAmount}</span>
  </div>

  <div class="meta-grid">
    <div class="meta-box"><strong>Customer:</strong><br/>${escapeHtml(job.customerName)}</div>
    <div class="meta-box"><strong>Print Spec:</strong><br/>${job.billablePagesPerCopy}p × ${job.copies}cp • ${job.colorMode.toUpperCase()} • ${job.sides}</div>
    <div class="meta-box"><strong>Target Printer:</strong><br/>${escapeHtml(job.assignedPrinter)}</div>
  </div>

  ${filesBody}

  <script>
    setTimeout(function() { try { window.focus(); window.print(); } catch (e) {} }, 450);
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

/**
 * Generates an A4 Printable Counter QR Standee Poster so cyber cafe owners can stick it on their desk.
 */
export function printCounterQRStandee(shop: QRPrintShopConfig, customerScanUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank', 'width=820,height=920');
  if (!win) {
    window.print();
    return false;
  }

  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=12&data=${encodeURIComponent(customerScanUrl)}`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Counter QR Poster — ${escapeHtml(shop.shopName)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif; margin: 0; padding: 20px; background: #F5F8FC; color: #061A36; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .poster { max-width: 680px; margin: 0 auto; background: linear-gradient(160deg, #031126 0%, #061A36 55%, #075ACB 100%); color: #FFFFFF; border-radius: 28px; padding: 36px; border: 4px solid #D6A12B; text-align: center; box-shadow: 0 20px 50px rgba(3,17,38,0.25); }
    .qr-card { background: #FFFFFF; display: inline-block; padding: 18px; border-radius: 22px; border: 4px solid #00BAF2; margin: 20px 0; }
    .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 20px; }
    .step { background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.25); border-radius: 14px; padding: 12px 8px; font-size: 12px; }
    @media print { .no-print { display: none !important; } body { background: #FFFFFF; padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="max-width:680px;margin:0 auto 12px;display:flex;justify-content:flex-end;gap:8px;">
    <button onclick="window.print()" style="padding:10px 18px;background:#075ACB;color:#FFF;border:none;border-radius:8px;font-weight:800;cursor:pointer;">Print A4 Counter Standee</button>
    <button onclick="window.close()" style="padding:10px 14px;background:#FFF;color:#061A36;border:1px solid #C2D0E3;border-radius:8px;font-weight:700;cursor:pointer;">Close</button>
  </div>
  <div class="poster">
    <div style="display:inline-block;background:#F3D477;color:#061A36;font-weight:900;font-size:12px;padding:5px 14px;border-radius:999px;letter-spacing:0.06em;">NO WHATSAPP • NO PEN DRIVE • INSTANT AUTO PRINT</div>
    <h1 style="font-size:32px;font-weight:900;margin:14px 0 6px;">${escapeHtml(shop.shopName)}</h1>
    <div style="font-size:15px;color:#00BAF2;font-weight:800;">Scan QR Code to Print Instantly • ${escapeHtml(shop.shopCode)}</div>

    <div class="qr-card">
      <img src="${qrImgUrl}" alt="Scan to Print QR" width="270" height="270" style="display:block;" />
      <div style="color:#061A36;font-weight:900;font-size:14px;margin-top:8px;">📱 Point Camera & Scan to Upload & Print</div>
    </div>

    <div style="font-size:14px;color:#E2E8F0;margin-bottom:10px;">
      B/W Print: <strong>₹${shop.rates.bwSingle}/pg</strong> • Color Print: <strong>₹${shop.rates.colorSingle}/pg</strong> • 4x6 Photo: <strong>₹${shop.rates.photo4x6}</strong>
    </div>

    <div class="steps">
      <div class="step"><strong>1. Scan QR</strong><br/>No App Needed</div>
      <div class="step"><strong>2. Upload File</strong><br/>PDF / Photo / Doc</div>
      <div class="step"><strong>3. Pay UPI</strong><br/>Direct & Instant</div>
      <div class="step"><strong>4. Collect Print</strong><br/>Auto-Delete Safe</div>
    </div>

    <div style="margin-top:18px;font-size:12px;color:#F3D477;font-weight:700;">
      UPI VPA: ${escapeHtml(shop.upiVpa)} • Helpline: ${escapeHtml(shop.phone)}
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

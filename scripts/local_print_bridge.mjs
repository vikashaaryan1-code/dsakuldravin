import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';

const PORT = Number(process.env.PRINT_BRIDGE_PORT || 7744);
const CLOUD_URL = (process.env.CLOUD_URL || 'https://ds.akuldravin.com').replace(/\/+$/, '');
const LOCAL_API_URL = 'http://127.0.0.1:5000';
const SPOOL_DIR = path.join(os.tmpdir(), 'adcs-qrprint-spool');
const LEDGER_FILE = path.join(SPOOL_DIR, 'printed-jobs.json');

if (!fs.existsSync(SPOOL_DIR)) fs.mkdirSync(SPOOL_DIR, { recursive: true });

function loadPrintedIds() {
  try {
    if (fs.existsSync(LEDGER_FILE)) {
      const arr = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8'));
      return new Set(Array.isArray(arr) ? arr : []);
    }
  } catch {}
  return new Set();
}

function savePrintedIds(set) {
  try {
    const recent = Array.from(set).slice(-500);
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(recent), 'utf8');
  } catch {}
}

const printedJobIds = loadPrintedIds();

function listOsPrinters() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      execFile(
        'powershell',
        ['-NoProfile', '-Command', 'Get-Printer | Select-Object -ExpandProperty Name'],
        { timeout: 5000 },
        (err, stdout) => {
          if (err || !stdout) return resolve([]);
          const names = stdout
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean);
          resolve(names);
        }
      );
    } else {
      execFile('lpstat', ['-a'], { timeout: 3000 }, (err, stdout) => {
        if (err || !stdout) return resolve([]);
        const names = stdout
          .split(/\r?\n/)
          .map((line) => line.split(/\s+/)[0])
          .filter(Boolean);
        resolve(names);
      });
    }
  });
}

function pickTargetPrinter(osPrinters, colorMode, requestedName) {
  const isColor = colorMode === 'color' || colorMode === 'photo';
  if (requestedName && osPrinters.includes(requestedName)) return requestedName;

  if (isColor) {
    const epson = osPrinters.find((p) => /epson/i.test(p));
    if (epson) return epson;
  } else {
    const hp = osPrinters.find((p) => /\bhp\b/i.test(p) || /laserjet/i.test(p));
    if (hp) return hp;
  }
  return requestedName || osPrinters[0] || (isColor ? 'Epson Color Printer' : 'HP B&W Printer');
}

function printSingleCopyWindows(filePath, printerName) {
  return new Promise((resolve, reject) => {
    const ext = path.extname(filePath).toLowerCase();
    const safeFile = filePath.replace(/'/g, "''");
    const safePrinter = printerName.replace(/'/g, "''");

    if (ext === '.txt') {
      const psScript = `Get-Content -Raw -Encoding UTF8 '${safeFile}' | Out-Printer -Name '${safePrinter}'`;
      return execFile('powershell', ['-NoProfile', '-Command', psScript], { timeout: 20000 }, (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    }

    if (['.png', '.jpg', '.jpeg', '.bmp', '.gif'].includes(ext)) {
      return execFile('mspaint', ['/pt', filePath, printerName], { timeout: 25000 }, (paintErr) => {
        if (!paintErr) return resolve(true);
        const fallback = `Start-Process -FilePath '${safeFile}' -Verb PrintTo -ArgumentList '${safePrinter}' -WindowStyle Hidden`;
        execFile('powershell', ['-NoProfile', '-Command', fallback], { timeout: 20000 }, (fbErr) => {
          if (fbErr) return reject(fbErr);
          resolve(true);
        });
      });
    }

    const psScript = `Start-Process -FilePath '${safeFile}' -Verb PrintTo -ArgumentList '${safePrinter}' -WindowStyle Hidden`;
    execFile('powershell', ['-NoProfile', '-Command', psScript], { timeout: 25000 }, (err) => {
      if (err) return reject(err);
      resolve(true);
    });
  });
}

async function sendFileToOsPrinter(filePath, printerName, copies = 1) {
  const safeCopies = Math.max(1, Math.min(50, Number(copies) || 1));
  if (process.platform === 'win32') {
    for (let i = 0; i < safeCopies; i += 1) {
      await printSingleCopyWindows(filePath, printerName);
    }
    return true;
  }

  return new Promise((resolve, reject) => {
    execFile('lp', ['-d', printerName, '-n', String(safeCopies), filePath], { timeout: 20000 }, (err) => {
      if (err) return reject(err);
      resolve(true);
    });
  });
}

async function executeJobOnOsPrinter(job) {
  const osPrinters = await listOsPrinters();
  const printerUsed = pickTargetPrinter(osPrinters, job.colorMode || 'bw', job.assignedPrinter);
  const files = Array.isArray(job.files) ? job.files : [];
  const dispatchedFiles = [];

  for (let i = 0; i < files.length; i += 1) {
    const f = files[i];
    const safeBase = (f.fileName || `doc-${i + 1}.txt`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const outPath = path.join(SPOOL_DIR, `${job.tokenCode || 'QR'}-${Date.now()}-${safeBase}`);

    if (typeof f.previewDataUrl === 'string' && f.previewDataUrl.includes(',')) {
      const b64 = f.previewDataUrl.split(',')[1];
      fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
      await sendFileToOsPrinter(outPath, printerUsed, job.copies || 1);
      dispatchedFiles.push(outPath);
    } else {
      const txtPath = outPath.endsWith('.txt') ? outPath : `${outPath}.txt`;
      const content =
        f.textPreview ||
        [
          '=== AKUL DRAVIN QR se PRINT SLIP ===',
          `Token: ${job.tokenCode || job.id}`,
          `Customer: ${job.customerName || 'Walk-in Customer'}`,
          `File: ${f.fileName || 'Document'}`,
          `Mode: ${String(job.colorMode || 'bw').toUpperCase()} | Paper: ${job.paperSize || 'A4'} | Copies: ${job.copies || 1}`,
          `Printer: ${printerUsed}`,
          `Payment: ${job.paymentStatus || 'PAID'} (Rs.${job.totalAmount || 0})`,
        ].join('\n');
      fs.writeFileSync(txtPath, content, 'utf8');
      await sendFileToOsPrinter(txtPath, printerUsed, job.copies || 1);
      dispatchedFiles.push(txtPath);
    }
  }

  // Zero-retention cleanup after OS print spooling
  setTimeout(() => {
    for (const p of dispatchedFiles) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {}
    }
  }, 15000).unref();

  return { printerUsed, filesSpooled: dispatchedFiles.length };
}

async function pollApiTarget(baseUrl) {
  try {
    const res = await fetch(`${baseUrl}/api/qr-print/jobs`);
    if (!res.ok) return false;
    const data = await res.json();
    const jobs = Array.isArray(data?.jobs) ? data.jobs : [];

    for (const job of jobs) {
      if (job?.status === 'AUTO_PRINTING' && job?.paymentStatus === 'PAID' && !printedJobIds.has(job.id)) {
        printedJobIds.add(job.id);
        savePrintedIds(printedJobIds);
        console.log(`\n[AUTO-PRINT] Paid job ${job.tokenCode} (${job.colorMode}) -> spooling...`);
        try {
          const result = await executeJobOnOsPrinter(job);
          console.log(`[AUTO-PRINT] Printed ${job.tokenCode} cleanly on: ${result.printerUsed}`);
          await fetch(`${baseUrl}/api/qr-print/jobs/${job.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'PRINTED' }),
          }).catch(() => {});
        } catch (err) {
          console.error(`[AUTO-PRINT ERROR] Job ${job.tokenCode}:`, err?.message || err);
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === 'GET' && req.url === '/health') {
    const osPrinters = await listOsPrinters();
    const hp = osPrinters.find((p) => /\bhp\b/i.test(p) || /laserjet/i.test(p)) || null;
    const epson = osPrinters.find((p) => /epson/i.test(p)) || null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(
      JSON.stringify({
        ok: true,
        platform: process.platform,
        installedPrinters: osPrinters,
        detectedPrinters: { hp, epson },
        cloudSync: CLOUD_URL,
      })
    );
  }

  if (req.method === 'POST' && req.url === '/print') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 25 * 1024 * 1024) req.destroy();
    });
    req.on('end', async () => {
      try {
        const body = JSON.parse(raw || '{}');
        if (body.jobId) {
          printedJobIds.add(body.jobId);
          savePrintedIds(printedJobIds);
        }
        const result = await executeJobOnOsPrinter(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            printerUsed: result.printerUsed,
            filesSpooled: result.filesSpooled,
          })
        );
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: err?.message || 'Print spool failed' }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', async () => {
  const osPrinters = await listOsPrinters();
  const hp = pickTargetPrinter(osPrinters, 'bw', null);
  const epson = pickTargetPrinter(osPrinters, 'color', null);
  console.log('================================================================');
  console.log('  QR se PRINT • WINDOWS AUTO-PRINT AGENT (HP B&W + EPSON COLOR)');
  console.log(`  Local Bridge HTTP : http://127.0.0.1:${PORT}`);
  console.log(`  Cloud Sync Server : ${CLOUD_URL}`);
  console.log(`  Installed Printers: ${osPrinters.length > 0 ? osPrinters.join(', ') : 'None detected yet'}`);
  console.log(`  B&W Default -> HP : ${hp}`);
  console.log(`  Color       -> Epson: ${epson}`);
  console.log('================================================================');

  setInterval(() => {
    pollApiTarget(CLOUD_URL);
    pollApiTarget(LOCAL_API_URL);
  }, 3500).unref();
});

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';

const PORT = 7744;
const SPOOL_DIR = path.join(os.tmpdir(), 'adcs-qrprint-spool');
if (!fs.existsSync(SPOOL_DIR)) fs.mkdirSync(SPOOL_DIR, { recursive: true });

function listOsPrinters() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      execFile(
        'powershell',
        ['-NoProfile', '-Command', 'Get-Printer | Select-Object -ExpandProperty Name'],
        { timeout: 4000 },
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

function sendFileToOsPrinter(filePath, printerName, copies = 1) {
  return new Promise((resolve, reject) => {
    if (process.platform === 'win32') {
      const safeFile = filePath.replace(/'/g, "''");
      const safePrinter = printerName.replace(/'/g, "''");
      const psScript = filePath.toLowerCase().endsWith('.txt')
        ? `Get-Content -Raw '${safeFile}' | Out-Printer -Name '${safePrinter}'`
        : `Start-Process -FilePath '${safeFile}' -Verb PrintTo -ArgumentList '${safePrinter}' -WindowStyle Hidden`;
      execFile('powershell', ['-NoProfile', '-Command', psScript], { timeout: 15000 }, (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    } else {
      execFile('lp', ['-d', printerName, '-n', String(Math.max(1, copies)), filePath], { timeout: 15000 }, (err) => {
        if (err) return reject(err);
        resolve(true);
      });
    }
  });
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
        const osPrinters = await listOsPrinters();
        const printerUsed = pickTargetPrinter(osPrinters, body.colorMode || 'bw', body.assignedPrinter);
        const files = Array.isArray(body.files) ? body.files : [];
        const dispatchedFiles = [];

        for (let i = 0; i < files.length; i += 1) {
          const f = files[i];
          const safeBase = (f.fileName || `doc-${i + 1}.txt`).replace(/[^a-zA-Z0-9._-]/g, '_');
          const outPath = path.join(SPOOL_DIR, `${body.tokenCode || 'QR'}-${Date.now()}-${safeBase}`);

          if (typeof f.previewDataUrl === 'string' && f.previewDataUrl.includes(',')) {
            const b64 = f.previewDataUrl.split(',')[1];
            fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
          } else {
            const txtPath = outPath.endsWith('.txt') ? outPath : `${outPath}.txt`;
            fs.writeFileSync(
              txtPath,
              f.textPreview || `QR se PRINT Job ${body.tokenCode}\nCustomer: ${body.customerName}\nFile: ${f.fileName}\nPrinter: ${printerUsed}\n`,
              'utf8'
            );
            await sendFileToOsPrinter(txtPath, printerUsed, body.copies || 1);
            dispatchedFiles.push(txtPath);
            continue;
          }

          await sendFileToOsPrinter(outPath, printerUsed, body.copies || 1);
          dispatchedFiles.push(outPath);
        }

        // Auto-shred spooled temporary files 15 seconds after OS spooling
        setTimeout(() => {
          for (const p of dispatchedFiles) {
            try {
              if (fs.existsSync(p)) fs.unlinkSync(p);
            } catch {}
          }
        }, 15000).unref();

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            printerUsed,
            filesSpooled: dispatchedFiles.length,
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

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[QR se PRINT] Local HP (B&W) + Epson (Color) Print Bridge listening on http://127.0.0.1:${PORT}`);
});

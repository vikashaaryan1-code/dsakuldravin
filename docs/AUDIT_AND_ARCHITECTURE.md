# AKUL DRAVIN DIGITAL SERVICES (ADCS) — Website Audit, AI Agentic Architecture & Deployment Dossier

Canonical Production Domain: `https://ds.akuldravin.com`

---

## 1. Deep Audit Findings & Fixes Applied
| Issue Identified in Audit | Resolution Implemented in Codebase |
| --- | --- |
| **Hardcoded 16 Sectors vs 17 Catalog Sectors** (`serviceCategories.length === 17`) | Updated `HomePage.tsx`, `GlassNavbar.tsx`, and `AutoSeoAeoHead.tsx` to dynamically read `serviceCategories.length` (17 verified sectors). |
| **Hardcoded `"59+"` service counts & unverified promotional copy** (`Guaranteed ₹50-₹500 Cashback`, `Pre-Approved Loans`, `0% Convenience Surcharge`) | Replaced with dynamic `services.length`, transparent ADCS fee + statutory govt fee + 18% GST separation, and eligibility/terms-subject disclosures (`AtoZ3DGlassServicesHub.tsx`, `FintechSuperAppGrid.tsx`). |
| **Disconnected Apply flows / static decorative UPI SVG** | Added `"Apply with QUANTUM AI"` inline button on `ServiceCard.tsx` alongside guided Form Modal, and replaced static SVG in `FintechSuperAppGrid.tsx` with real scannable `<ScannableQRImage />`. |
| **Unprotected Cyber Café PC Matrix & Operator Consoles** | Locked Cyber Café PC grid (`PC-01`..`PC-08`), POS, and `/qr-print` Operator Desk behind authenticated login (`ProtectedRoute.tsx`, `CyberCafePage.tsx`, `QRSePrintPage.tsx`). |
| **Top Portals Bar Always Cluttering Public Header** | Updated `RoleSwitcherBar.tsx` to be **hidden by default** with a clean 1-click **Show ADCS Portals / Hide** toggle persisted in `localStorage`. |
| **Unpaid Service Dispatch & Client-Only Wallet State** | Added backend Pay-First HTTP `402` guard (`/api/applications/auto-dispatch`), idempotent Payment Intent separation (`/api/payments/intent`), Refund endpoint (`/api/payments/refund`), and persistent backend Wallet Ledger (`/api/wallet/ledger`, `/api/wallet/transact`). |

---

## 2. Implemented Architecture
- **Frontend:** React 18, TypeScript, Vite 5 SPA with 3D Glassmorphism (`design-system.css`), route-level dynamic SEO/AEO schema (`AutoSeoAeoHead.tsx`), and PWA Service Worker (`public/sw.js`).
- **QUANTUM AI 12-Agent Engine (`quantumAgentEngine.ts` & `QuantumAIPanel.tsx`):**
  - Orchestrates `Master AI Orchestrator`, `Service Discovery Agent`, `Document AI & OCR Agent`, `Eligibility Agent`, `Form Filling Agent`, `Validation Agent`, `Payment Agent`, `Submission Agent`, `Receipt Agent`, `Tracking Agent`, `Cyber Café Agent`, and `Support Agent`.
  - Runs end-to-end inside the conversational drawer: **Natural Language Intent (Hindi/English/Hinglish + Voice)** -> **OCR Extract (PDF/Image/DOCX/TXT + Verhoeff Aadhaar check)** -> **Dynamic Form + Missing Field Audit** -> **Explicit DPDP Consent** -> **Payment Intent (Service Fee + Statutory Govt Fee + 18% GST)** -> **Branded Service Receipt & Application ID**.
  - Persists interrupted workflows in `localStorage` and `/api/ai/workflows` for exact step resumption.
- **QR se PRINT 2-Printer Auto-Routing (`qrPrintEngine.ts`, `LandingQRPrintWidget.tsx`, `local_print_bridge.mjs`):**
  - Landing page counter QR widget + `/qr-print` full studio.
  - Routes Black & White jobs to **HP LaserJet** and Color/Photo jobs to **Epson EcoTank**.
  - Dispatches directly to local Windows/OS printers via optional `scripts/local_print_bridge.mjs` (`127.0.0.1:7744`) or opens browser print spooler automatically right after payment.
- **Security Controls (`server/server.mjs`):**
  - OWASP API rate limiting (`240 req/min` HTTP `429`), HTTP `402` Pay-First guard, idempotency deduplication keys on Payment Intents & Wallet transactions, DPDP explicit consent check (`403`) on OCR extraction, 10MB MIME-checked file uploads, PII redaction (`maskPiiValue`) in audit logs, and security response headers.
- **Daily Automatic SEO & AEO:**
  - Dynamic `/sitemap.xml`, `/robots.txt` (`GPTBot`, `OAI-SearchBot`, `Google-Extended`, `PerplexityBot`, `ClaudeBot`, `Applebot`), `/llms.txt`, `/llms-full.txt`, `/api/seo/aeo-feed.json`, 24h in-server scheduler (`refreshDailySeoAeoIndex`), plus GitHub Actions daily cron (`.github/workflows/daily-seo-aeo.yml`).

---

## 3. Production Gaps & External Integrations Requiring Credentials / Authorization
> In compliance with RBI Payment Aggregator Directions, NPCI UPI/AEPS/BBPS guidelines, UIDAI regulations, DPDP Act 2023 / Rules 2025, and Zero-Bypass policy:

1. **External Statutory & Government Portals (Zero-Bypass Policy):**
   - Official PAN (NSDL/UTIITSL), Passport Seva (MEA), UIDAI Aadhaar, IRCTC Rail, GSTN, and State e-District portals require citizen OTP, biometric L1 RD service, or CAPTCHA authentication directly on authority domains. ADCS issues **service order receipts and tax invoices**, never forged government certificates.
2. **Payment Aggregator / Bank Settlement:**
   - Currently operates with UPI deep-link Intent + UTR reference verification and sandbox order HMAC signing (`WEBHOOK_SIGNING_SECRET`). Live automated webhook settlement requires merchant onboarding with an RBI-authorized Payment Aggregator / acquiring bank API key.
3. **Cloud Database / Object Storage & Malware Scanning:**
   - Current single-container deployment uses persistent JSON ledger storage (`server/data/store.json`). High-concurrency multi-tenant scale can swap `readDB`/`writeDB` to PostgreSQL + Redis + S3 encrypted object storage with AV scanning (`ClamAV`).
4. **Live LLM Gateway (Optional Enhancement):**
   - Built-in deterministic orchestrator & OCR parser work offline with zero external dependency. Set `GEMINI_API_KEY` on the backend to enable live conversational Gemini synthesis alongside the structured workflow engine.

---

## 4. Deployment & Verification Steps
```powershell
# 1. Build production bundle, refresh SEO/AEO timestamps, commit & push to GitHub main
cd "c:\Projects\AD DDIGITAL"; npm run deploy:ds

# 2. Start Backend & Run Automated Test Suite (optional local check)
npm run server
npm test

# 3. Start Local Windows HP (B&W) + Epson (Color) Silent Print Bridge on shop PC
npm run print-bridge
```
Then click **Redeploy** in Coolify (`dsakuldravin`) and hard-refresh `https://ds.akuldravin.com` (`Ctrl+Shift+R`).

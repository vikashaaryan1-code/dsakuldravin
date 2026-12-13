import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BANNERS_DIR = path.join(ROOT_DIR, 'public', 'banners');

if (!fs.existsSync(BANNERS_DIR)) {
  fs.mkdirSync(BANNERS_DIR, { recursive: true });
}

const BANNER_SOURCES = [
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/hero_ecosystem_1797162327323.jpg',
    dest: 'hero-ecosystem.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/qr_auto_print_1797162347447.jpg',
    dest: 'qr-auto-print.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/csc_photo_pvc_1797162366302.jpg',
    dest: 'csc-photo-pvc.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/gov_egovernance_1797162389048.jpg',
    dest: 'gov-egovernance.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/fintech_superapp_1797162327930.jpg',
    dest: 'fintech-superapp.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/business_gst_1797162396440.jpg',
    dest: 'business-gst.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/travel_irctc_1797162362844.jpg',
    dest: 'travel-irctc.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/astrology_kundli_1797162375721.jpg',
    dest: 'astrology-kundli.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/property_real_estate_1797162519537.jpg',
    dest: 'property-real-estate.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/construction_boq_1797162537991.jpg',
    dest: 'construction-boq.jpg',
  },
  {
    src: 'C:/Users/pc/.gemini/antigravity/brain/68ef067e-ef30-42c8-ae7b-b1016af2ab12/cctv_security_1797162559151.jpg',
    dest: 'cctv-security.jpg',
  },
];

let copied = 0;
for (const item of BANNER_SOURCES) {
  const destPath = path.join(BANNERS_DIR, item.dest);
  if (fs.existsSync(item.src)) {
    fs.copyFileSync(item.src, destPath);
    copied += 1;
  }
}

console.log(`[Banners] Synced ${copied}/${BANNER_SOURCES.length} 3D Glass banners to public/banners/`);

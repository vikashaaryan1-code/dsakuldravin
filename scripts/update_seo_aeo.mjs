import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const todayDate = new Date().toISOString().split('T')[0];

const sitemapPath = path.join(ROOT_DIR, 'public', 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const original = fs.readFileSync(sitemapPath, 'utf8');
  const updated = original.replace(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g, `<lastmod>${todayDate}</lastmod>`);
  fs.writeFileSync(sitemapPath, updated, 'utf8');
  console.log(`[SEO] Updated public/sitemap.xml lastmod stamps to ${todayDate}`);
}

const llmsPath = path.join(ROOT_DIR, 'public', 'llms.txt');
if (fs.existsSync(llmsPath)) {
  const original = fs.readFileSync(llmsPath, 'utf8');
  const updated = original.replace(/^> Last Updated: .*$/m, `> Last Updated: ${todayDate} (Auto-synced daily by ADCS Daily SEO & AEO Scheduler)`);
  fs.writeFileSync(llmsPath, updated, 'utf8');
  console.log(`[AEO] Updated public/llms.txt timestamp to ${todayDate}`);
}

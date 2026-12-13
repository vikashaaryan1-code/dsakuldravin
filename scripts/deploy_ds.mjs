import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function run(cmd) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { cwd: ROOT_DIR, stdio: 'inherit' });
}

console.log('=====================================================');
console.log('  AKUL DRAVIN DIGITAL SERVICES - DEPLOY DS.AKULDRAVIN.COM');
console.log('=====================================================');

run('node scripts/sync_banners.mjs');
run('node scripts/update_seo_aeo.mjs');
run('npm run build');
run('git add .');

const dirty = execSync('git status --porcelain', { cwd: ROOT_DIR, encoding: 'utf8' }).trim();
if (dirty) {
  run('git commit -m "Deploy 3D Glass Pay-First Security, A-to-Z Automation & Daily SEO/AEO to ds.akuldravin.com"');
} else {
  console.log('\nNo new uncommitted changes detected; pushing current HEAD...');
}

run('git push origin main');

console.log('\nSUCCESS! Code pushed to origin/main.');
console.log('Next: Open Coolify -> dsakuldravin -> Redeploy (if auto-webhook is off), then press Ctrl+Shift+R on https://ds.akuldravin.com');

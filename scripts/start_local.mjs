import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

console.log('=====================================================');
console.log('  STARTING ADCS FULL-STACK LOCAL DEV (PORTS 5000 + 3000)');
console.log('=====================================================');

const backend = spawn(process.execPath, ['server/server.mjs'], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
});

const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const frontend = spawn(npmBin, ['run', 'dev'], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

backend.on('exit', (code) => {
  if (code && code !== 0) console.error(`[Backend] exited with code ${code}`);
});
frontend.on('exit', (code) => {
  if (code && code !== 0) console.error(`[Frontend] exited with code ${code}`);
});

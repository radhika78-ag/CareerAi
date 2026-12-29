import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = Number.parseInt(process.env.PORT || '5000', 10);
const HEALTH_URL = `http://127.0.0.1:${PORT}/api/health`;
const TIMEOUT_MS = 15000;
const INTERVAL_MS = 250;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForBackend() {
  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(HEALTH_URL);
      if (res.ok) {
        console.log(`[Frontend] Backend ready at ${HEALTH_URL}. Starting Vite...`);
        return true;
      }
    } catch {
      // Backend still booting — retry shortly
    }
    await sleep(INTERVAL_MS);
  }
  console.error(
    `[Frontend] Timed out waiting for backend health check at ${HEALTH_URL} after ${TIMEOUT_MS / 1000}s.`
  );
  return false;
}

const ready = await waitForBackend();
if (!ready) {
  process.exit(1);
}

const viteEntry = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
const child = spawn(process.execPath, [viteEntry], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (!child.killed) child.kill(sig);
  });
}

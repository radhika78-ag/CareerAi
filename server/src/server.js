import { config } from './config/env.js';
import { initDatabase } from './db/init.js';
import { closeDb } from './db/connection.js';
import { createApp } from './app.js';

let server = null;
let shuttingDown = false;

function shutdown(signal, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n[Backend] ${signal} received. Closing server and SQLite database...`);

  const finalize = () => {
    try {
      closeDb();
    } catch (err) {
      console.error('[Backend] Error closing SQLite database:', err.message);
    }
    process.exit(exitCode);
  };

  if (server && server.listening) {
    server.close(finalize);
    // Do not hang forever on keep-alive sockets during dev restart
    setTimeout(finalize, 3000).unref();
  } else {
    finalize();
  }
}

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.stack || reason.message : String(reason);
  console.error('[Backend] Unhandled Promise Rejection:', msg);
});

process.on('uncaughtException', (err) => {
  console.error('[Backend] Uncaught Exception:', err.stack || err.message);
  shutdown('uncaughtException', 1);
});

try {
  initDatabase();
} catch (err) {
  console.error(`[Backend] Failed to initialize SQLite database at ${config.dbPath}:`, err.message);
  process.exit(1);
}

const app = createApp();

server = app.listen(config.port, () => {
  console.log(
    `[Backend] CareerAI API listening on http://localhost:${config.port} (${config.nodeEnv})`
  );
  console.log(`[Backend] Health check: http://localhost:${config.port}/api/health`);
  console.log(`[Backend] SQLite database: ${config.dbPath}`);
  console.log(
    `[Backend] Gemini API key: ${config.geminiApiKey ? 'configured' : 'NOT configured (AI endpoints will return 503)'}`
  );
});

server.on('error', (err) => {
  if (err?.code === 'EADDRINUSE') {
    console.error(
      `[Backend] Port ${config.port} is already in use by another process.\n` +
        `[Backend] Refusing to start a duplicate backend instance.\n` +
        `[Backend] Stop the existing process on port ${config.port} before running npm run dev.`
    );
    closeDb();
    process.exit(1);
  }
  console.error('[Backend] HTTP server error:', err.stack || err.message);
  shutdown('serverError', 1);
});

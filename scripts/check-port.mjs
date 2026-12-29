import net from 'node:net';

const PORT = Number.parseInt(process.env.PORT || '5000', 10);

function checkPortAvailable(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', (err) => {
      if (err?.code === 'EADDRINUSE') {
        resolve({ available: false, reason: 'EADDRINUSE' });
      } else {
        resolve({ available: false, reason: err?.message || 'unknown error' });
      }
    });
    tester.once('listening', () => {
      tester.close(() => resolve({ available: true }));
    });
    tester.listen(port);
  });
}

const result = await checkPortAvailable(PORT);
if (!result.available) {
  console.error(
    `[Dev Startup] Port ${PORT} is already in use (${result.reason}).\n` +
      `[Dev Startup] Refusing to start a duplicate backend instance.\n` +
      `[Dev Startup] Stop the existing process listening on port ${PORT} and run "npm run dev" again.`
  );
  process.exit(1);
}

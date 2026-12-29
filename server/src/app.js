import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/env.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import libraryRoutes from './routes/libraryRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import aiFeaturesRoutes from './routes/aiFeaturesRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (config.isProduction) {
    app.set('trust proxy', 1);
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
          'img-src': ["'self'", 'data:', 'https:'],
        },
      },
    })
  );
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      // Allow non-browser / same-origin requests without Origin header
      if (!origin) return callback(null, { origin: true, credentials: true });
      // Allow explicitly configured origins (e.g., localhost:5173 in dev or custom domains)
      if (config.clientOrigins.includes(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      // Allow same-origin requests when frontend and API share one host (e.g., Render)
      const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
        .split(',')[0]
        .trim();
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .trim();
      if (host && origin === `${proto}://${host}`) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error('Origin not allowed by CORS'));
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // API Routes
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/resumes', resumeRoutes);
  app.use('/api/library', libraryRoutes);
  app.use('/api/analyses', analysisRoutes);
  app.use('/api/features', aiFeaturesRoutes);
  app.use('/api', workspaceRoutes);

  // Return JSON 404 for unknown /api routes instead of falling through to SPA HTML
  app.use('/api', notFoundHandler);

  // Serve built Vite frontend (combined single-service deployment)
  const indexHtmlPath = path.join(config.clientDistDir, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(config.clientDistDir, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        return next();
      }
      return res.sendFile(indexHtmlPath);
    });
  }

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

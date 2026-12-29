import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const parseOrigins = (raw) =>
  (raw || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const resolvedDbPath = process.env.DB_PATH
  ? path.isAbsolute(process.env.DB_PATH)
    ? process.env.DB_PATH
    : path.resolve(SERVER_ROOT, process.env.DB_PATH)
  : path.join(SERVER_ROOT, 'data', 'career_coach.db');

const resolvedStorageDir = process.env.RESUME_STORAGE_DIR
  ? path.isAbsolute(process.env.RESUME_STORAGE_DIR)
    ? process.env.RESUME_STORAGE_DIR
    : path.resolve(SERVER_ROOT, process.env.RESUME_STORAGE_DIR)
  : path.join(SERVER_ROOT, 'storage', 'resumes');

const resolvedTempUploadDir = process.env.TEMP_UPLOAD_DIR
  ? path.isAbsolute(process.env.TEMP_UPLOAD_DIR)
    ? process.env.TEMP_UPLOAD_DIR
    : path.resolve(SERVER_ROOT, process.env.TEMP_UPLOAD_DIR)
  : path.join(os.tmpdir(), 'arcc-resume-uploads');

const primaryGeminiModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
const fallbackGeminiModels = (process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.1-flash-lite')
  .split(',')
  .map((s) => s.trim())
  .filter((m) => m && m !== primaryGeminiModel);

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number.parseInt(process.env.PORT || '5000', 10),
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  dbPath: resolvedDbPath,
  resumeStorageDir: resolvedStorageDir,
  tempUploadDir: resolvedTempUploadDir,
  clientDistDir: path.resolve(SERVER_ROOT, '../dist'),
  sessionCookieName: process.env.SESSION_COOKIE_NAME || 'arcc_session',
  sessionTtlDays: Math.max(1, Number.parseInt(process.env.SESSION_TTL_DAYS || '7', 10)),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: primaryGeminiModel,
  geminiFallbackModels: Array.from(new Set(fallbackGeminiModels)),
};

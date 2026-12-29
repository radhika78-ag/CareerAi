import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { config } from '../config/env.js';
import {
  analyzeActiveResume,
  uploadAndAnalyzeResume,
  analyzeSavedResume,
  listAnalyses,
  getAnalysis,
  deleteAnalysis,
} from '../controllers/analysisController.js';
import { requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../utils/httpError.js';
import { MAX_RESUME_FILE_SIZE_BYTES } from '../services/resumeParserService.js';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = config.tempUploadDir;
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ext === '.pdf' || ext === '.docx' ? ext : '.tmp';
    cb(null, `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${safeExt}`);
  },
});

const ALLOWED_EXTS = new Set(['.pdf', '.docx']);

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_RESUME_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return cb(
        new AppError(
          400,
          'Unsupported file type. Please upload a PDF (.pdf) or Word (.docx) document.'
        )
      );
    }
    return cb(null, true);
  },
});

function handleSingleResumeUpload(req, res, next) {
  upload.single('resume')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof AppError) return next(err);
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(413, 'File is too large. Maximum allowed resume size is 5 MB.')
        );
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
        return next(new AppError(400, 'Please upload a single file using the "resume" field.'));
      }
      return next(new AppError(400, `Upload error: ${err.message}`));
    }
    return next(err);
  });
}

// Protect all analysis endpoints
router.use(requireAuth);

const analyzeLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 10 });

router.post('/active', analyzeLimiter, analyzeActiveResume);
router.post('/upload', analyzeLimiter, handleSingleResumeUpload, uploadAndAnalyzeResume);
router.post('/saved/:resumeId', analyzeLimiter, analyzeSavedResume);
router.get('/', listAnalyses);
router.get('/:id', getAnalysis);
router.delete('/:id', deleteAnalysis);

export default router;

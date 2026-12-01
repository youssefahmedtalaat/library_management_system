import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { errorResponse } from '../utils/response.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIMES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/svg+xml', '.svg']
]);

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTS.has(rawExt)
      ? (rawExt === '.jpeg' ? '.jpg' : rawExt)
      : (ALLOWED_MIMES.get(file.mimetype) || '.jpg');
    const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`;
    cb(null, uniqueName);
  }
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_MIMES.has(file.mimetype) || (ext && !ALLOWED_EXTS.has(ext))) {
    const err = new Error('Unsupported file type. Allowed formats: JPG, PNG, WEBP, SVG.');
    err.code = 'INVALID_FILE_TYPE';
    err.status = 400;
    return cb(err, false);
  }
  cb(null, true);
}

const uploadInstance = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
});

/**
 * Express middleware that handles a single 'file' upload, validates size/type,
 * strips dangerous SVG scripts if SVG, and attaches req.uploadedAsset.
 */
export function singleImageUpload(req, res, next) {
  uploadInstance.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return errorResponse(res, 'Image size must not exceed 5 MB', 'FILE_TOO_LARGE', 400);
      }
      return errorResponse(
        res,
        err.message || 'File upload failed',
        err.code || 'UPLOAD_ERROR',
        err.status || 400
      );
    }

    if (!req.file) {
      return errorResponse(res, 'No image file provided', 'NO_FILE', 400);
    }

    // Extra safety check for SVG uploads: block embedded scripts or inline event handlers
    if (req.file.mimetype === 'image/svg+xml' || req.file.filename.endsWith('.svg')) {
      try {
        const svgContent = fs.readFileSync(req.file.path, 'utf8');
        if (/<script\b|onload\s*=|onerror\s*=|javascript:/i.test(svgContent)) {
          fs.unlinkSync(req.file.path);
          return errorResponse(res, 'SVG file contains disallowed active scripts', 'UNSAFE_SVG', 400);
        }
      } catch {
        try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
        return errorResponse(res, 'Unable to read uploaded SVG file', 'UPLOAD_ERROR', 400);
      }
    }

    req.uploadedAsset = {
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype
    };
    next();
  });
}

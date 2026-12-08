import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from './env.js';
import { AppError } from '../shared/errors/AppError.js';

const uploadPath = path.resolve(env.serverRoot, env.UPLOAD_DIR);

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Map([
  ['application/pdf', ['.pdf']],
  ['image/png', ['.png']],
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/webp', ['.webp']],
  ['text/csv', ['.csv']],
]);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadPath);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
  },
  fileFilter(_req, file, cb) {
    const allowedExts = ALLOWED_MIME_TYPES.get(file.mimetype);
    const ext = path.extname(file.originalname).toLowerCase();

    if (!allowedExts || !allowedExts.includes(ext)) {
      return cb(
        new AppError(
          `Unsupported file type or extension (${file.mimetype})`,
          400,
          'UNSUPPORTED_FILE_TYPE'
        )
      );
    }

    return cb(null, true);
  },
});

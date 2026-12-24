const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const multer = require('multer');
const {
  UPLOADS_ROOT,
  ALLOWED_FOLDERS,
  detectImageExtensionByMagicBytes,
} = require('../utils/fileValidator');
const mediaModel = require('../models/mediaModel');

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 8,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error('Format gambar hanya boleh JPG, PNG, atau WEBP.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err, false);
    }
    return cb(null, true);
  },
});

/**
 * Middleware pembungkus multer agar error ukuran / tipe file diarahkan ramah ke flash session.
 */
function uploadSingleImage(fieldName, redirectPath) {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (!err) return next();

      let message = 'Gagal memproses unggahan gambar.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = 'Ukuran gambar maksimal 2 MB.';
      } else if (err.code === 'INVALID_FILE_TYPE') {
        message = err.message;
      }

      if (req.session) {
        req.session.flash = { type: 'error', message };
      }
      const target = typeof redirectPath === 'function' ? redirectPath(req) : redirectPath;
      return res.redirect(target);
    });
  };
}

function uploadMultipleImages(fieldName, maxCount, redirectPath) {
  return (req, res, next) => {
    upload.array(fieldName, maxCount)(req, res, (err) => {
      if (!err) return next();

      let message = 'Gagal memproses unggahan dokumentasi gambar.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = 'Setiap gambar dokumentasi maksimal berukuran 2 MB.';
      } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        message = `Maksimal unggah ${maxCount} gambar sekaligus.`;
      } else if (err.code === 'INVALID_FILE_TYPE') {
        message = err.message;
      }

      if (req.session) {
        req.session.flash = { type: 'error', message };
      }
      const target = typeof redirectPath === 'function' ? redirectPath(req) : redirectPath;
      return res.redirect(target);
    });
  };
}

/**
 * Memvalidasi isi file (magic bytes), membuat nama acak UUID, dan menyimpannya ke uploads/<folder>.
 * TODO(security): Integrasikan pemindaian antivirus/malware di lingkungan produksi sebelum menyimpan file permanen.
 *
 * @param {Express.Multer.File} file
 * @param {'profile'|'projects'} folder
 * @returns {Promise<string>} Nama file aman yang tersimpan
 */
async function saveValidatedImage(file, folder) {
  if (!ALLOWED_FOLDERS.has(folder)) {
    throw new Error('Folder tujuan unggahan tidak valid.');
  }

  const verifiedExt = detectImageExtensionByMagicBytes(file.buffer);
  if (!verifiedExt) {
    const err = new Error('Isi file tidak cocok dengan format gambar JPG, PNG, atau WEBP yang valid.');
    err.code = 'INVALID_FILE_CONTENT';
    throw err;
  }

  const safeFilename = `${crypto.randomUUID()}${verifiedExt}`;
  const mimeType = MIME_BY_EXT[verifiedExt] || 'application/octet-stream';

  // Simpan permanen di database PostgreSQL (wajib untuk Vercel Serverless yang read-only)
  await mediaModel.saveMedia({
    filename: safeFilename,
    folder,
    mimeType,
    data: file.buffer,
  });

  // Simpan juga ke disk lokal saat development (bukan di Vercel)
  if (!process.env.VERCEL) {
    const targetDir = path.resolve(UPLOADS_ROOT, folder);
    await fs.mkdir(targetDir, { recursive: true });
    const destination = path.resolve(targetDir, safeFilename);
    if (!destination.startsWith(targetDir + path.sep)) {
      throw new Error('Path tujuan file tidak valid.');
    }
    await fs.writeFile(destination, file.buffer, { mode: 0o644 });
  }

  return safeFilename;
}

module.exports = {
  MAX_FILE_SIZE,
  uploadSingleImage,
  uploadMultipleImages,
  saveValidatedImage,
};

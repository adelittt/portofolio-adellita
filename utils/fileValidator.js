const fs = require('fs/promises');
const path = require('path');
const mediaModel = require('../models/mediaModel');

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');
const ALLOWED_FOLDERS = new Set(['profile', 'projects']);

/**
 * Memeriksa magic bytes pada Buffer untuk memastikan file benar-benar JPG, PNG, atau WEBP.
 * Mengembalikan ekstensi yang terverifikasi ('.jpg' | '.png' | '.webp') atau null jika tidak valid.
 *
 * @param {Buffer} buffer
 * @returns {string|null}
 */
function detectImageExtensionByMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }

  // WEBP: "RIFF" .... "WEBP"
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return '.webp';
  }

  return null;
}

/**
 * Menghapus file upload lama secara aman dengan proteksi path traversal.
 *
 * @param {'profile'|'projects'} folder
 * @param {string|null|undefined} filename
 */
async function safeDeleteUpload(folder, filename) {
  if (!ALLOWED_FOLDERS.has(folder) || !filename || typeof filename !== 'string') {
    return;
  }

  const safeName = path.basename(filename);
  if (!safeName || safeName !== filename) {
    return;
  }

  const folderDir = path.resolve(UPLOADS_ROOT, folder);
  const resolvedPath = path.resolve(folderDir, safeName);

  if (!resolvedPath.startsWith(folderDir + path.sep)) {
    return;
  }

  try {
    await mediaModel.deleteMedia(folder, safeName);
  } catch (err) {
    console.error('[UPLOAD] Gagal menghapus file media di database:', err.message);
  }

  if (!process.env.VERCEL) {
    try {
      await fs.unlink(resolvedPath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.error('[UPLOAD] Gagal menghapus file lama:', err.message);
      }
    }
  }
}

module.exports = {
  UPLOADS_ROOT,
  ALLOWED_FOLDERS,
  detectImageExtensionByMagicBytes,
  safeDeleteUpload,
};

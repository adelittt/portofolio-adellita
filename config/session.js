const crypto = require('crypto');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { pool } = require('./db');

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Mengambil SESSION_SECRET dari environment.
 * Tidak pernah menggunakan string literal fallback.
 * Di produksi: wajib ada (fail closed). Di development: buat secret acak sementara dengan peringatan.
 */
function resolveSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.trim().length >= 32) {
    return secret.trim();
  }

  if (isProduction) {
    throw new Error(
      'SESSION_SECRET wajib diatur di lingkungan produksi dengan minimal 32 karakter acak.'
    );
  }

  console.warn(
    '[SECURITY WARNING] SESSION_SECRET belum diatur atau terlalu pendek (< 32 karakter). ' +
      'Menggunakan secret sementara yang dibuat acak (sesi akan reset saat server restart).'
  );
  return crypto.randomBytes(32).toString('hex');
}

function createSessionMiddleware() {
  return session({
    store: new pgSession({
      pool,
      tableName: 'session',
      createTableIfMissing: false,
      pruneSessionInterval: process.env.VERCEL ? false : 60 * 15,
    }),
    // Prefix __Host- membutuhkan atribut Secure (HTTPS), digunakan di produksi.
    // TODO(security): Pastikan produksi selalu berjalan di balik HTTPS agar __Host- cookie aktif.
    name: isProduction ? '__Host-portfolio.sid' : 'portfolio.sid',
    secret: resolveSessionSecret(),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    proxy: isProduction,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000, // 2 jam masa aktif sesi
    },
  });
}

module.exports = {
  createSessionMiddleware,
};

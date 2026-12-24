const crypto = require('crypto');

/**
 * Menghasilkan dan menyediakan CSRF Synchronizer Token berbasis sesi.
 */
function attachCsrfToken(req, res, next) {
  if (!req.session) {
    return next(new Error('Session middleware belum diinisialisasi sebelum CSRF middleware.'));
  }

  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }

  res.locals.csrfToken = req.session.csrfToken;
  return next();
}

/**
 * Memvalidasi token CSRF pada setiap permintaan state-changing (POST).
 * Menggunakan timingSafeEqual untuk mencegah timing attack.
 */
function verifyCsrfToken(req, res, next) {
  const sessionToken = req.session && req.session.csrfToken;
  const submittedToken =
    (req.body && typeof req.body._csrf === 'string' && req.body._csrf) ||
    (typeof req.headers['x-csrf-token'] === 'string' && req.headers['x-csrf-token']) ||
    '';

  if (!sessionToken || !submittedToken) {
    return res.status(403).send('Permintaan ditolak: token CSRF tidak ditemukan.');
  }

  const expectedBuf = Buffer.from(sessionToken, 'utf8');
  const submittedBuf = Buffer.from(submittedToken, 'utf8');

  if (
    expectedBuf.length !== submittedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, submittedBuf)
  ) {
    return res.status(403).send('Permintaan ditolak: token CSRF tidak valid.');
  }

  return next();
}

module.exports = {
  attachCsrfToken,
  verifyCsrfToken,
};

/**
 * Middleware proteksi seluruh route Panel Admin (/admin).
 */
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.admin || !req.session.admin.id) {
    if (req.session) {
      req.session.flash = {
        type: 'error',
        message: 'Silakan login terlebih dahulu untuk mengakses Panel Admin.',
      };
    }
    return res.redirect('/admin/login');
  }

  res.locals.currentAdmin = req.session.admin;
  return next();
}

/**
 * Mencegah admin yang sudah login membuka halaman login lagi.
 */
function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.admin && req.session.admin.id) {
    return res.redirect('/admin');
  }
  return next();
}

module.exports = {
  requireAdmin,
  redirectIfAuthenticated,
};

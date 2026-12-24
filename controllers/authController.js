const crypto = require('crypto');
const bcrypt = require('bcrypt');
const adminModel = require('../models/adminModel');

// Hash dummy valid (cost 12) agar waktu verifikasi tetap seragam saat username tidak ditemukan
const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6P6N7E4iZ1jQ8oP0kG6k1p5r4Q6t1pK';

function renderLogin(req, res) {
  const flash = req.session.flash || null;
  delete req.session.flash;

  return res.render('admin/login', {
    pageTitle: 'Login Panel Admin — Portofolio',
    extraCss: '/css/admin.css',
    flash,
  });
}

async function handleLogin(req, res, next) {
  try {
    const identifier = typeof req.body.identifier === 'string' ? req.body.identifier.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!identifier || !password || identifier.length > 120 || password.length > 128) {
      req.session.flash = {
        type: 'error',
        message: 'Username/email dan password wajib diisi.',
      };
      return res.redirect('/admin/login');
    }

    const admin = await adminModel.findByUsernameOrEmail(identifier);
    const hashToCheck = admin ? admin.password_hash : DUMMY_PASSWORD_HASH;
    const isMatch = await bcrypt.compare(password, hashToCheck);

    if (!admin || !isMatch) {
      req.session.flash = {
        type: 'error',
        message: 'Username/email atau password salah.',
      };
      return res.redirect('/admin/login');
    }

    // TODO(security): Pertimbangkan penambahan MFA (TOTP) dan/atau OAuth2/OIDC untuk akun admin produksi.
    // Regenerasi ID sesi setelah login untuk mencegah serangan session fixation
    return req.session.regenerate((regenErr) => {
      if (regenErr) return next(regenErr);

      req.session.admin = {
        id: admin.id,
        username: admin.username,
        email: admin.email,
      };
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
      req.session.flash = {
        type: 'success',
        message: `Selamat datang kembali, ${admin.username}.`,
      };

      return req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);
        return res.redirect('/admin');
      });
    });
  } catch (err) {
    return next(err);
  }
}

function handleLogout(req, res, next) {
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieName = isProduction ? '__Host-portfolio.sid' : 'portfolio.sid';

  return req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie(cookieName, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
    });
    return res.redirect('/admin/login');
  });
}

module.exports = {
  renderLogin,
  handleLogin,
  handleLogout,
};

const rateLimit = require('express-rate-limit');

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    if (req.session) {
      req.session.flash = {
        type: 'error',
        message: 'Terlalu banyak pengiriman pesan. Silakan coba lagi dalam 15 menit.',
      };
    }
    return res.status(429).redirect('/#kontak');
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) => {
    if (req.session) {
      req.session.flash = {
        type: 'error',
        message: 'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.',
      };
    }
    return res.status(429).redirect('/admin/login');
  },
});

module.exports = {
  contactLimiter,
  loginLimiter,
};

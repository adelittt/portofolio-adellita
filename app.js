require('dotenv').config();
const path = require('path');
const express = require('express');
const { testConnection } = require('./config/db');
const { createSessionMiddleware } = require('./config/session');
const { securityHeaders } = require('./middlewares/securityMiddleware');
const { attachCsrfToken } = require('./middlewares/csrfMiddleware');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Nonaktifkan header X-Powered-By
app.disable('x-powered-by');

if (isProduction) {
  app.set('trust proxy', 1);
}

// View engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Header keamanan & pembatasan metode HTTP
app.use(securityHeaders);

// File statis (CSS & JS publik)
app.use(
  express.static(path.join(__dirname, 'public'), {
    dotfiles: 'ignore',
    maxAge: isProduction ? '1d' : 0,
  })
);

// Parser body form dengan batas ukuran aman
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Sesi tersimpan di PostgreSQL & CSRF token
app.use(createSessionMiddleware());
app.use(attachCsrfToken);

// Route Halaman Publik & Panel Admin
app.use('/', publicRoutes);
app.use('/admin', adminRoutes);

// Handler 404
app.use((req, res) => {
  res.status(404).send('Halaman tidak ditemukan.');
});

// Handler Error Global (tidak membocorkan detail stack/SQL ke pengguna)
app.use((err, req, res, _next) => {
  console.error('[APP ERROR]', err.message);
  if (res.headersSent) return;
  res.status(500).send('Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.');
});

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await testConnection();
    console.log('[DB] Koneksi PostgreSQL berhasil.');
    app.listen(PORT, HOST, () => {
      console.log(`[SERVER] Berjalan di http://${HOST}:${PORT}`);
    });
  } catch (err) {
    console.error('[STARTUP ERROR] Gagal terhubung ke PostgreSQL:', err.message);
    process.exit(1);
  }
}

if (require.main === module && !process.env.VERCEL) {
  startServer();
}

module.exports = app;

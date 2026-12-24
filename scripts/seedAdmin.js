require('dotenv').config();
const bcrypt = require('bcrypt');
const { pool, query } = require('../config/db');

const BCRYPT_SALT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8;

async function seedAdmin() {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!username || !email || !password) {
    console.error(
      '[SEED ERROR] Pastikan ADMIN_USERNAME, ADMIN_EMAIL, dan ADMIN_PASSWORD telah diisi pada file .env.'
    );
    process.exitCode = 1;
    return;
  }

  if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
    console.error(
      '[SEED ERROR] ADMIN_USERNAME harus 3–50 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau strip.'
    );
    process.exitCode = 1;
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('[SEED ERROR] Format ADMIN_EMAIL tidak valid.');
    process.exitCode = 1;
    return;
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(
      `[SEED ERROR] ADMIN_PASSWORD minimal harus ${MIN_PASSWORD_LENGTH} karakter (disarankan 12+ karakter).`
    );
    process.exitCode = 1;
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const result = await query(
      `INSERT INTO admins (username, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (username)
       DO UPDATE SET
         email = EXCLUDED.email,
         password_hash = EXCLUDED.password_hash,
         updated_at = NOW()
       RETURNING id, username, email, created_at, updated_at`,
      [username, email, passwordHash]
    );

    const admin = result.rows[0];
    console.log(
      `[SEED OK] Akun admin siap digunakan (id=${admin.id}, username=${admin.username}).`
    );
  } catch (err) {
    console.error('[SEED ERROR] Gagal melakukan seed akun admin:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedAdmin();

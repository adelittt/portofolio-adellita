const { query } = require('../config/db');

async function findByUsernameOrEmail(identifier) {
  const normalized = String(identifier || '').trim();
  const result = await query(
    `SELECT id, username, email, password_hash, created_at, updated_at
     FROM admins
     WHERE username = $1 OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [normalized]
  );
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await query(
    `SELECT id, username, email, created_at, updated_at
     FROM admins
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  findByUsernameOrEmail,
  findById,
};

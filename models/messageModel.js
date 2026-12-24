const { query } = require('../config/db');

async function createMessage({ senderName, senderEmail, subject, body }) {
  const result = await query(
    `INSERT INTO messages (sender_name, sender_email, subject, body)
     VALUES ($1, $2, $3, $4)
     RETURNING id, sender_name, sender_email, subject, body, is_read, created_at`,
    [senderName, senderEmail, subject, body]
  );
  return result.rows[0];
}

async function getAllMessages() {
  const result = await query(
    `SELECT id, sender_name, sender_email, subject, body, is_read, created_at
     FROM messages
     ORDER BY is_read ASC, created_at DESC, id DESC`
  );
  return result.rows;
}

async function getRecentMessages(limit = 5) {
  const result = await query(
    `SELECT id, sender_name, subject, is_read, created_at
     FROM messages
     ORDER BY created_at DESC, id DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

async function countMessages() {
  const result = await query('SELECT COUNT(*)::int AS total FROM messages');
  return result.rows[0].total;
}

async function countUnreadMessages() {
  const result = await query(
    'SELECT COUNT(*)::int AS total FROM messages WHERE is_read = FALSE'
  );
  return result.rows[0].total;
}

async function markAsRead(id) {
  const result = await query(
    `UPDATE messages
     SET is_read = TRUE
     WHERE id = $1
     RETURNING id, is_read`,
    [id]
  );
  return result.rows[0] || null;
}

async function deleteMessage(id) {
  const result = await query(
    `DELETE FROM messages
     WHERE id = $1
     RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  createMessage,
  getAllMessages,
  getRecentMessages,
  countMessages,
  countUnreadMessages,
  markAsRead,
  deleteMessage,
};

const { query } = require('../config/db');

async function saveMedia({ filename, folder, mimeType, data }) {
  await query(
    `INSERT INTO media_files (filename, folder, mime_type, data)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (filename)
     DO UPDATE SET folder = EXCLUDED.folder, mime_type = EXCLUDED.mime_type, data = EXCLUDED.data`,
    [filename, folder, mimeType, data]
  );
}

async function getMedia(folder, filename) {
  const result = await query(
    `SELECT filename, folder, mime_type, data
     FROM media_files
     WHERE folder = $1 AND filename = $2
     LIMIT 1`,
    [folder, filename]
  );
  return result.rows[0] || null;
}

async function deleteMedia(folder, filename) {
  await query(
    `DELETE FROM media_files
     WHERE folder = $1 AND filename = $2`,
    [folder, filename]
  );
}

module.exports = {
  saveMedia,
  getMedia,
  deleteMedia,
};

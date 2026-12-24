const { query } = require('../config/db');

async function getAllSkills() {
  const result = await query(
    `SELECT id, name, category, level, sort_order, created_at
     FROM skills
     ORDER BY sort_order ASC, id ASC`
  );
  return result.rows;
}

async function createSkill({ name, category, level, sortOrder }) {
  const result = await query(
    `INSERT INTO skills (name, category, level, sort_order)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, category, level, sort_order, created_at`,
    [name, category, level, sortOrder]
  );
  return result.rows[0];
}

async function deleteSkill(id) {
  const result = await query(
    `DELETE FROM skills
     WHERE id = $1
     RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = {
  getAllSkills,
  createSkill,
  deleteSkill,
};

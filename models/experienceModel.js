const { query } = require('../config/db');

async function getAllExperiences() {
  const result = await query(
    `SELECT id, type, title, organization, period, location, description, highlights, sort_order
     FROM experiences
     ORDER BY sort_order ASC, id ASC`
  );
  return result.rows;
}

module.exports = {
  getAllExperiences,
};

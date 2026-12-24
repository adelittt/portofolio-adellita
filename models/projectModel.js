const { query } = require('../config/db');

async function getAllProjects() {
  const result = await query(
    `SELECT id, title, category, short_description, description, technologies,
            image_path, demo_url, github_url, featured, created_at, updated_at
     FROM projects
     ORDER BY featured DESC, created_at DESC, id DESC`
  );
  return result.rows;
}

async function getRecentProjects(limit = 5) {
  const result = await query(
    `SELECT id, title, category, created_at
     FROM projects
     ORDER BY created_at DESC, id DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

async function getCategories() {
  const result = await query(
    `SELECT DISTINCT category
     FROM projects
     ORDER BY category ASC`
  );
  return result.rows.map((row) => row.category);
}

async function getProjectById(id) {
  const result = await query(
    `SELECT id, title, category, short_description, description, technologies,
            image_path, demo_url, github_url, featured, created_at, updated_at
     FROM projects
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function countProjects() {
  const result = await query('SELECT COUNT(*)::int AS total FROM projects');
  return result.rows[0].total;
}

async function createProject(data) {
  const result = await query(
    `INSERT INTO projects (
       title, category, short_description, description, technologies,
       image_path, demo_url, github_url, featured
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      data.title,
      data.category,
      data.shortDescription,
      data.description,
      data.technologies,
      data.imagePath || null,
      data.demoUrl,
      data.githubUrl,
      data.featured,
    ]
  );
  return result.rows[0];
}

async function updateProject(id, data) {
  const result = await query(
    `UPDATE projects
     SET title = $1,
         category = $2,
         short_description = $3,
         description = $4,
         technologies = $5,
         image_path = $6,
         demo_url = $7,
         github_url = $8,
         featured = $9,
         updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      data.title,
      data.category,
      data.shortDescription,
      data.description,
      data.technologies,
      data.imagePath,
      data.demoUrl,
      data.githubUrl,
      data.featured,
      id,
    ]
  );
  return result.rows[0] || null;
}

async function getProjectImages(projectId) {
  const result = await query(
    `SELECT id, project_id, image_path, caption, sort_order, created_at
     FROM project_images
     WHERE project_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [projectId]
  );
  return result.rows;
}

async function addProjectImage({ projectId, imagePath, caption = null, sortOrder = 0 }) {
  const result = await query(
    `INSERT INTO project_images (project_id, image_path, caption, sort_order)
     VALUES ($1, $2, $3, $4)
     RETURNING id, project_id, image_path, caption, sort_order, created_at`,
    [projectId, imagePath, caption, sortOrder]
  );
  return result.rows[0];
}

async function deleteProjectImage(imageId, projectId) {
  const result = await query(
    `DELETE FROM project_images
     WHERE id = $1 AND project_id = $2
     RETURNING id, image_path`,
    [imageId, projectId]
  );
  return result.rows[0] || null;
}

async function deleteProject(id) {
  const gallery = await getProjectImages(id);
  const result = await query(
    `DELETE FROM projects
     WHERE id = $1
     RETURNING id, image_path`,
    [id]
  );
  const deleted = result.rows[0] || null;
  if (!deleted) return null;
  return {
    ...deleted,
    galleryPaths: gallery.map((item) => item.image_path),
  };
}

module.exports = {
  getAllProjects,
  getRecentProjects,
  getCategories,
  getProjectById,
  getProjectImages,
  addProjectImage,
  deleteProjectImage,
  countProjects,
  createProject,
  updateProject,
  deleteProject,
};

const { query } = require('../config/db');

async function getProfile() {
  const result = await query(
    `SELECT id, full_name, headline, bio, photo_path, birth_info, location,
            education, email, phone, github_url, linkedin_url, instagram_url,
            website_url, updated_at
     FROM profile
     WHERE id = 1`
  );
  return result.rows[0] || null;
}

async function updateProfile(data) {
  const result = await query(
    `UPDATE profile
     SET full_name = $1,
         headline = $2,
         bio = $3,
         birth_info = $4,
         location = $5,
         education = $6,
         email = $7,
         phone = $8,
         github_url = $9,
         linkedin_url = $10,
         instagram_url = $11,
         website_url = $12,
         updated_at = NOW()
     WHERE id = 1
     RETURNING *`,
    [
      data.fullName,
      data.headline,
      data.bio,
      data.birthInfo,
      data.location,
      data.education,
      data.email,
      data.phone,
      data.githubUrl,
      data.linkedinUrl,
      data.instagramUrl,
      data.websiteUrl,
    ]
  );
  return result.rows[0] || null;
}

async function updatePhoto(photoPath) {
  const result = await query(
    `UPDATE profile
     SET photo_path = $1,
         updated_at = NOW()
     WHERE id = 1
     RETURNING id, photo_path, updated_at`,
    [photoPath]
  );
  return result.rows[0] || null;
}

module.exports = {
  getProfile,
  updateProfile,
  updatePhoto,
};

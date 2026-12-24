const express = require('express');
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const { requireAdmin, redirectIfAuthenticated } = require('../middlewares/authMiddleware');
const { verifyCsrfToken } = require('../middlewares/csrfMiddleware');
const { loginLimiter } = require('../middlewares/rateLimitMiddleware');
const { uploadSingleImage, uploadMultipleImages } = require('../config/multer');
const { parsePositiveInt } = require('../utils/validators');

const router = express.Router();

// Route Login (belum memerlukan autentikasi)
router.get('/login', redirectIfAuthenticated, authController.renderLogin);
router.post('/login', redirectIfAuthenticated, loginLimiter, verifyCsrfToken, authController.handleLogin);

// Semua route di bawah ini wajib login sebagai admin
router.use(requireAdmin);

// Logout
router.post('/logout', verifyCsrfToken, authController.handleLogout);

// Dashboard
router.get('/', adminController.renderDashboard);

// Profil, Foto Profil, Kontak & Skill
router.get('/profil', adminController.renderProfile);
router.post(
  '/profil/foto',
  uploadSingleImage('photo', '/admin/profil'),
  verifyCsrfToken,
  adminController.updatePhoto
);
router.post('/profil', verifyCsrfToken, adminController.updateProfile);
router.post('/skills', verifyCsrfToken, adminController.createSkill);
router.post('/skills/:id/hapus', verifyCsrfToken, adminController.deleteSkill);

// CRUD Project
router.get('/projects', adminController.listProjects);
router.get('/projects/tambah', adminController.renderNewProjectForm);
router.post(
  '/projects/tambah',
  uploadSingleImage('image', '/admin/projects/tambah'),
  verifyCsrfToken,
  adminController.createProject
);
router.get('/projects/:id/edit', adminController.renderEditProjectForm);
router.post(
  '/projects/:id/edit',
  uploadSingleImage('image', (req) => {
    const id = parsePositiveInt(req.params.id);
    return id ? `/admin/projects/${id}/edit` : '/admin/projects';
  }),
  verifyCsrfToken,
  adminController.updateProject
);
router.post('/projects/:id/hapus', verifyCsrfToken, adminController.deleteProject);
router.post(
  '/projects/:id/dokumentasi',
  uploadMultipleImages('gallery_images', 8, (req) => {
    const id = parsePositiveInt(req.params.id);
    return id ? `/admin/projects/${id}/edit#galeri-dokumentasi` : '/admin/projects';
  }),
  verifyCsrfToken,
  adminController.addProjectGallery
);
router.post(
  '/projects/:id/dokumentasi/:imageId/hapus',
  verifyCsrfToken,
  adminController.deleteProjectGalleryImage
);

// Pesan Masuk
router.get('/pesan', adminController.listMessages);
router.post('/pesan/:id/baca', verifyCsrfToken, adminController.markMessageRead);
router.post('/pesan/:id/hapus', verifyCsrfToken, adminController.deleteMessage);

module.exports = router;

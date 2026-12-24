const express = require('express');
const publicController = require('../controllers/publicController');
const { verifyCsrfToken } = require('../middlewares/csrfMiddleware');
const { contactLimiter } = require('../middlewares/rateLimitMiddleware');

const router = express.Router();

router.get('/', publicController.renderHome);
router.get(['/tentang', '/project', '/experience', '/skills', '/kontak'], publicController.renderHome);
router.get('/projects', publicController.renderProjectsList);
router.get('/project/:id', publicController.renderProjectDetail);
router.post('/kontak', contactLimiter, verifyCsrfToken, publicController.submitContact);
router.get('/media/:folder/:filename', publicController.serveMedia);

module.exports = router;

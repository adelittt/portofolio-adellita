const profileModel = require('../models/profileModel');
const skillModel = require('../models/skillModel');
const projectModel = require('../models/projectModel');
const messageModel = require('../models/messageModel');
const { saveValidatedImage } = require('../config/multer');
const { safeDeleteUpload } = require('../utils/fileValidator');
const {
  parsePositiveInt,
  validateProfileForm,
  validateSkillForm,
  validateProjectForm,
} = require('../utils/validators');

function consumeFlash(req) {
  const flash = req.session.flash || null;
  delete req.session.flash;
  return flash;
}

// ============================================================================
// DASHBOARD
// ============================================================================
async function renderDashboard(req, res, next) {
  try {
    const [projectCount, messageCount, unreadMessageCount, recentProjects, recentMessages] =
      await Promise.all([
        projectModel.countProjects(),
        messageModel.countMessages(),
        messageModel.countUnreadMessages(),
        projectModel.getRecentProjects(5),
        messageModel.getRecentMessages(5),
      ]);

    return res.render('admin/dashboard', {
      pageTitle: 'Dashboard — Panel Admin',
      extraCss: '/css/admin.css',
      flash: consumeFlash(req),
      stats: {
        projectCount,
        messageCount,
        unreadMessageCount,
      },
      recentProjects,
      recentMessages,
    });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// PROFIL, FOTO PROFIL, KONTAK, & SKILL
// ============================================================================
async function renderProfile(req, res, next) {
  try {
    const [profile, skills] = await Promise.all([
      profileModel.getProfile(),
      skillModel.getAllSkills(),
    ]);

    return res.render('admin/profile', {
      pageTitle: 'Kelola Profil & Skill — Panel Admin',
      extraCss: '/css/admin.css',
      flash: consumeFlash(req),
      profile: profile || {},
      skills,
    });
  } catch (err) {
    return next(err);
  }
}

async function updatePhoto(req, res, next) {
  try {
    if (!req.file) {
      req.session.flash = {
        type: 'error',
        message: 'Pilih file foto profil terlebih dahulu (JPG, PNG, atau WEBP, maks 2 MB).',
      };
      return res.redirect('/admin/profil');
    }

    const currentProfile = await profileModel.getProfile();
    let newFilename;
    try {
      newFilename = await saveValidatedImage(req.file, 'profile');
    } catch (err) {
      if (err.code === 'INVALID_FILE_CONTENT') {
        req.session.flash = { type: 'error', message: err.message };
        return res.redirect('/admin/profil');
      }
      throw err;
    }

    await profileModel.updatePhoto(newFilename);

    if (currentProfile && currentProfile.photo_path) {
      await safeDeleteUpload('profile', currentProfile.photo_path);
    }

    req.session.flash = {
      type: 'success',
      message: 'Foto profil berhasil diperbarui.',
    };
    return res.redirect('/admin/profil');
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const validation = validateProfileForm(req.body);
    if (!validation.isValid) {
      req.session.flash = {
        type: 'error',
        message: validation.errors.join(' '),
      };
      return res.redirect('/admin/profil');
    }

    await profileModel.updateProfile(validation.data);

    req.session.flash = {
      type: 'success',
      message: 'Biodata dan informasi kontak berhasil disimpan.',
    };
    return res.redirect('/admin/profil');
  } catch (err) {
    return next(err);
  }
}

async function createSkill(req, res, next) {
  try {
    const validation = validateSkillForm(req.body);
    if (!validation.isValid) {
      req.session.flash = {
        type: 'error',
        message: validation.errors.join(' '),
      };
      return res.redirect('/admin/profil#skill-section');
    }

    await skillModel.createSkill(validation.data);

    req.session.flash = {
      type: 'success',
      message: 'Skill baru berhasil ditambahkan.',
    };
    return res.redirect('/admin/profil#skill-section');
  } catch (err) {
    return next(err);
  }
}

async function deleteSkill(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID skill tidak valid.' };
      return res.redirect('/admin/profil#skill-section');
    }

    const deleted = await skillModel.deleteSkill(id);
    if (!deleted) {
      req.session.flash = { type: 'error', message: 'Skill tidak ditemukan.' };
    } else {
      req.session.flash = { type: 'success', message: 'Skill berhasil dihapus.' };
    }
    return res.redirect('/admin/profil#skill-section');
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// CRUD PROJECT + UPLOAD GAMBAR
// ============================================================================
async function listProjects(req, res, next) {
  try {
    const projects = await projectModel.getAllProjects();
    return res.render('admin/projects', {
      pageTitle: 'Kelola Project — Panel Admin',
      extraCss: '/css/admin.css',
      flash: consumeFlash(req),
      projects,
    });
  } catch (err) {
    return next(err);
  }
}

function renderNewProjectForm(req, res) {
  return res.render('admin/projectForm', {
    pageTitle: 'Tambah Project — Panel Admin',
    extraCss: '/css/admin.css',
    flash: consumeFlash(req),
    isEdit: false,
    project: {},
  });
}

async function createProject(req, res, next) {
  try {
    const validation = validateProjectForm(req.body);
    if (!validation.isValid) {
      req.session.flash = {
        type: 'error',
        message: validation.errors.join(' '),
      };
      return res.redirect('/admin/projects/tambah');
    }

    let imagePath = null;
    if (req.file) {
      try {
        imagePath = await saveValidatedImage(req.file, 'projects');
      } catch (err) {
        if (err.code === 'INVALID_FILE_CONTENT') {
          req.session.flash = { type: 'error', message: err.message };
          return res.redirect('/admin/projects/tambah');
        }
        throw err;
      }
    }

    await projectModel.createProject({
      ...validation.data,
      imagePath,
    });

    req.session.flash = {
      type: 'success',
      message: 'Project baru berhasil ditambahkan.',
    };
    return res.redirect('/admin/projects');
  } catch (err) {
    return next(err);
  }
}

async function renderEditProjectForm(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID project tidak valid.' };
      return res.redirect('/admin/projects');
    }

    const [project, gallery] = await Promise.all([
      projectModel.getProjectById(id),
      projectModel.getProjectImages(id),
    ]);
    if (!project) {
      req.session.flash = { type: 'error', message: 'Project tidak ditemukan.' };
      return res.redirect('/admin/projects');
    }

    return res.render('admin/projectForm', {
      pageTitle: `Edit Project: ${project.title} — Panel Admin`,
      extraCss: '/css/admin.css',
      flash: consumeFlash(req),
      isEdit: true,
      project,
      gallery,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID project tidak valid.' };
      return res.redirect('/admin/projects');
    }

    const existing = await projectModel.getProjectById(id);
    if (!existing) {
      req.session.flash = { type: 'error', message: 'Project tidak ditemukan.' };
      return res.redirect('/admin/projects');
    }

    const validation = validateProjectForm(req.body);
    if (!validation.isValid) {
      req.session.flash = {
        type: 'error',
        message: validation.errors.join(' '),
      };
      return res.redirect(`/admin/projects/${id}/edit`);
    }

    let imagePath = existing.image_path;
    let oldImageToDelete = null;

    if (req.file) {
      try {
        imagePath = await saveValidatedImage(req.file, 'projects');
        oldImageToDelete = existing.image_path;
      } catch (err) {
        if (err.code === 'INVALID_FILE_CONTENT') {
          req.session.flash = { type: 'error', message: err.message };
          return res.redirect(`/admin/projects/${id}/edit`);
        }
        throw err;
      }
    }

    await projectModel.updateProject(id, {
      ...validation.data,
      imagePath,
    });

    if (oldImageToDelete) {
      await safeDeleteUpload('projects', oldImageToDelete);
    }

    req.session.flash = {
      type: 'success',
      message: 'Project berhasil diperbarui.',
    };
    return res.redirect('/admin/projects');
  } catch (err) {
    return next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID project tidak valid.' };
      return res.redirect('/admin/projects');
    }

    const deleted = await projectModel.deleteProject(id);
    if (!deleted) {
      req.session.flash = { type: 'error', message: 'Project tidak ditemukan.' };
      return res.redirect('/admin/projects');
    }

    if (deleted.image_path) {
      await safeDeleteUpload('projects', deleted.image_path);
    }
    if (Array.isArray(deleted.galleryPaths)) {
      await Promise.all(
        deleted.galleryPaths.map((filePath) => safeDeleteUpload('projects', filePath))
      );
    }

    req.session.flash = {
      type: 'success',
      message: 'Project beserta seluruh gambar dokumentasinya berhasil dihapus.',
    };
    return res.redirect('/admin/projects');
  } catch (err) {
    return next(err);
  }
}

async function addProjectGallery(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID project tidak valid.' };
      return res.redirect('/admin/projects');
    }

    const project = await projectModel.getProjectById(id);
    if (!project) {
      req.session.flash = { type: 'error', message: 'Project tidak ditemukan.' };
      return res.redirect('/admin/projects');
    }

    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) {
      req.session.flash = {
        type: 'error',
        message: 'Pilih minimal satu foto dokumentasi (JPG, PNG, atau WEBP, maks 2 MB per file).',
      };
      return res.redirect(`/admin/projects/${id}/edit#galeri-dokumentasi`);
    }

    const rawCaption = typeof req.body.caption === 'string' ? req.body.caption.trim() : '';
    const caption = rawCaption ? rawCaption.slice(0, 180) : null;

    let savedCount = 0;
    for (const file of files) {
      try {
        const filename = await saveValidatedImage(file, 'projects');
        await projectModel.addProjectImage({
          projectId: id,
          imagePath: filename,
          caption,
          sortOrder: savedCount,
        });
        savedCount++;
      } catch (err) {
        if (err.code !== 'INVALID_FILE_CONTENT') {
          throw err;
        }
      }
    }

    if (savedCount === 0) {
      req.session.flash = {
        type: 'error',
        message: 'Tidak ada file valid yang dapat disimpan. Pastikan file benar-benar JPG, PNG, atau WEBP.',
      };
    } else {
      req.session.flash = {
        type: 'success',
        message: `${savedCount} foto dokumentasi berhasil ditambahkan.`,
      };
    }
    return res.redirect(`/admin/projects/${id}/edit#galeri-dokumentasi`);
  } catch (err) {
    return next(err);
  }
}

async function deleteProjectGalleryImage(req, res, next) {
  try {
    const projectId = parsePositiveInt(req.params.id);
    const imageId = parsePositiveInt(req.params.imageId);

    if (!projectId || !imageId) {
      req.session.flash = { type: 'error', message: 'ID dokumentasi tidak valid.' };
      return res.redirect('/admin/projects');
    }

    const deleted = await projectModel.deleteProjectImage(imageId, projectId);
    if (!deleted) {
      req.session.flash = { type: 'error', message: 'Foto dokumentasi tidak ditemukan.' };
    } else {
      await safeDeleteUpload('projects', deleted.image_path);
      req.session.flash = { type: 'success', message: 'Foto dokumentasi berhasil dihapus.' };
    }

    return res.redirect(`/admin/projects/${projectId}/edit#galeri-dokumentasi`);
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// PESAN MASUK
// ============================================================================
async function listMessages(req, res, next) {
  try {
    const messages = await messageModel.getAllMessages();
    return res.render('admin/messages', {
      pageTitle: 'Pesan Masuk — Panel Admin',
      extraCss: '/css/admin.css',
      flash: consumeFlash(req),
      messages,
    });
  } catch (err) {
    return next(err);
  }
}

async function markMessageRead(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID pesan tidak valid.' };
      return res.redirect('/admin/pesan');
    }

    await messageModel.markAsRead(id);
    req.session.flash = {
      type: 'success',
      message: 'Pesan ditandai sudah dibaca.',
    };
    return res.redirect('/admin/pesan');
  } catch (err) {
    return next(err);
  }
}

async function deleteMessage(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      req.session.flash = { type: 'error', message: 'ID pesan tidak valid.' };
      return res.redirect('/admin/pesan');
    }

    const deleted = await messageModel.deleteMessage(id);
    if (!deleted) {
      req.session.flash = { type: 'error', message: 'Pesan tidak ditemukan.' };
    } else {
      req.session.flash = { type: 'success', message: 'Pesan berhasil dihapus.' };
    }
    return res.redirect('/admin/pesan');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  renderDashboard,
  renderProfile,
  updatePhoto,
  updateProfile,
  createSkill,
  deleteSkill,
  listProjects,
  renderNewProjectForm,
  createProject,
  renderEditProjectForm,
  updateProject,
  deleteProject,
  addProjectGallery,
  deleteProjectGalleryImage,
  listMessages,
  markMessageRead,
  deleteMessage,
};

const fs = require('fs');
const path = require('path');
const profileModel = require('../models/profileModel');
const skillModel = require('../models/skillModel');
const projectModel = require('../models/projectModel');
const messageModel = require('../models/messageModel');
const experienceModel = require('../models/experienceModel');
const mediaModel = require('../models/mediaModel');
const { isSafeHttpUrl, parsePositiveInt, validateContactForm } = require('../utils/validators');
const { encodeProjectId, decodeProjectToken } = require('../utils/urlCodec');

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');
const ALLOWED_MEDIA_FOLDERS = new Set(['profile', 'projects']);
const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const SKILL_CATEGORY_DESCRIPTIONS = {
  'Pengembangan Web & Bahasa': 'Pengembangan aplikasi web modern, OOP, serta pemrograman terstruktur untuk berbagai kebutuhan sistem.',
  'Basis Data & Analisis Sistem': 'Perancangan database relasional, pemodelan kebutuhan sistem (BRD/PRD), dan analisis proses bisnis.',
  'Tools & Deployment': 'Pengelolaan lingkungan pengembangan berbasis container, version control, hingga deployment ke VPS.',
  'Desain, Perkantoran & Nonteknis': 'Perancangan antarmuka, dokumentasi teknis, serta kolaborasi tim dan manajemen proyek.',
};

function getSkillMonogram(name) {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('laravel')) return { label: 'Lv', tone: 'rose' };
  if (lower.includes('php')) return { label: 'PHP', tone: 'indigo' };
  if (lower.includes('java')) return { label: 'Jv', tone: 'amber' };
  if (lower.includes('python')) return { label: 'Py', tone: 'blue' };
  if (lower.includes('c++')) return { label: 'C++', tone: 'navy' };
  if (lower.includes('postgres')) return { label: 'PG', tone: 'blue' };
  if (lower.includes('mariadb')) return { label: 'DB', tone: 'navy' };
  if (lower.includes('docker')) return { label: 'Dk', tone: 'sky' };
  if (lower.includes('github')) return { label: 'GH', tone: 'slate' };
  if (lower.includes('git')) return { label: 'Git', tone: 'amber' };
  if (lower.includes('nginx')) return { label: 'Nx', tone: 'sage' };
  if (lower.includes('vps')) return { label: 'VPS', tone: 'indigo' };
  if (lower.includes('figma')) return { label: 'Fg', tone: 'rose' };
  if (lower.includes('notion')) return { label: 'N', tone: 'slate' };
  if (lower.includes('word') || lower.includes('excel') || lower.includes('office')) return { label: 'Ms', tone: 'blue' };
  if (lower.includes('brd') || lower.includes('prd')) return { label: 'Doc', tone: 'sage' };
  if (lower.includes('use case')) return { label: 'UML', tone: 'indigo' };
  if (lower.includes('crm')) return { label: 'CRM', tone: 'rose' };
  const clean = String(name || '')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return { label: clean || '•', tone: 'sage' };
}

function groupSkillsByCategory(skills) {
  const grouped = new Map();
  for (const skill of skills) {
    if (!grouped.has(skill.category)) {
      grouped.set(skill.category, []);
    }
    grouped.get(skill.category).push({
      ...skill,
      badge: getSkillMonogram(skill.name),
    });
  }
  return Array.from(grouped.entries()).map(([category, items]) => ({
    category,
    description:
      SKILL_CATEGORY_DESCRIPTIONS[category] ||
      'Keahlian dan perangkat pendukung yang digunakan dalam pengerjaan proyek.',
    items,
  }));
}

async function renderHome(req, res, next) {
  try {
    const [profile, skills, projects, categories, experiences] = await Promise.all([
      profileModel.getProfile(),
      skillModel.getAllSkills(),
      projectModel.getAllProjects(),
      projectModel.getCategories(),
      experienceModel.getAllExperiences(),
    ]);

    const organizations = experiences
      .filter((item) => item.type === 'organization')
      .map((item) => ({
        ...item,
        bulletList: String(item.description || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        highlightList: String(item.highlights || '')
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      }));

    const flash = req.session.flash || null;
    const formValues = req.session.contactFormValues || {};
    delete req.session.flash;
    delete req.session.contactFormValues;

    const safeProfile = profile || {
      full_name: 'Nama Lengkap',
      headline: 'Full-Stack Web Developer',
      bio: 'Profil belum dikonfigurasi.',
      photo_path: null,
      birth_info: '',
      location: '',
      education: '',
      email: 'email@example.com',
      phone: '',
      github_url: '',
      linkedin_url: '',
      instagram_url: '',
      website_url: '',
    };

    const formattedProjects = projects.map((project) => ({
      ...project,
      token: encodeProjectId(project.id),
      techList: project.technologies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      safeDemoUrl: isSafeHttpUrl(project.demo_url) ? project.demo_url : null,
      safeGithubUrl: isSafeHttpUrl(project.github_url) ? project.github_url : null,
    }));

    const folderTones = ['blue', 'sage', 'rose'];
    const folderMap = new Map();
    for (const proj of formattedProjects) {
      if (!folderMap.has(proj.category)) {
        folderMap.set(proj.category, []);
      }
      folderMap.get(proj.category).push(proj);
    }

    const projectFolders = Array.from(folderMap.entries()).map(([category, items], idx) => ({
      category,
      count: items.length,
      tone: folderTones[idx % folderTones.length],
      previews: items.slice(0, 3).map((item) => ({
        title: item.title,
        image: item.image_path
          ? `/media/projects/${encodeURIComponent(item.image_path)}`
          : '/images/project-placeholder.jpg',
        isPlaceholder: !item.image_path,
      })),
    }));

    return res.render('public/index', {
      pageTitle: `${safeProfile.full_name} — Portofolio Profesional`,
      profile: {
        ...safeProfile,
        safeGithubUrl: isSafeHttpUrl(safeProfile.github_url) ? safeProfile.github_url : null,
        safeLinkedinUrl: isSafeHttpUrl(safeProfile.linkedin_url) ? safeProfile.linkedin_url : null,
        safeInstagramUrl: isSafeHttpUrl(safeProfile.instagram_url) ? safeProfile.instagram_url : null,
        safeWebsiteUrl: isSafeHttpUrl(safeProfile.website_url) ? safeProfile.website_url : null,
      },
      skillGroups: groupSkillsByCategory(skills),
      projects: formattedProjects,
      projectFolders,
      categories,
      organizations,
      flash,
      formValues,
    });
  } catch (err) {
    return next(err);
  }
}

async function submitContact(req, res, next) {
  try {
    const validation = validateContactForm(req.body);

    if (!validation.isValid) {
      req.session.flash = {
        type: 'error',
        message: validation.errors.join(' '),
      };
      req.session.contactFormValues = {
        sender_name: validation.data.senderName,
        sender_email: validation.data.senderEmail,
        subject: validation.data.subject,
        body: validation.data.body,
      };
      return res.redirect('/kontak');
    }

    await messageModel.createMessage(validation.data);

    req.session.flash = {
      type: 'success',
      message: 'Terima kasih! Pesan Anda berhasil dikirim dan akan segera saya balas.',
    };
    return res.redirect('/kontak');
  } catch (err) {
    return next(err);
  }
}

/**
 * Menyajikan file gambar upload dari disk lokal (dev) atau tabel media_files PostgreSQL (Vercel/Supabase).
 */
async function serveMedia(req, res, next) {
  const folder = String(req.params.folder || '');
  const rawFilename = String(req.params.filename || '');

  if (!ALLOWED_MEDIA_FOLDERS.has(folder)) {
    return res.status(404).send('Berkas tidak ditemukan.');
  }

  const safeFilename = path.basename(rawFilename);
  const ext = path.extname(safeFilename).toLowerCase();
  const contentType = MIME_BY_EXT[ext];

  if (!safeFilename || safeFilename !== rawFilename || !contentType) {
    return res.status(404).send('Berkas tidak ditemukan.');
  }

  const folderDir = path.resolve(UPLOADS_ROOT, folder);
  const resolvedPath = path.resolve(folderDir, safeFilename);

  if (!resolvedPath.startsWith(folderDir + path.sep)) {
    return res.status(403).send('Akses ditolak.');
  }

  try {
    if (!process.env.VERCEL && fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      res.setHeader('Content-Type', contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.sendFile(resolvedPath, (sendErr) => {
        if (sendErr) return next(sendErr);
      });
    }

    const media = await mediaModel.getMedia(folder, safeFilename);
    if (!media || !media.data) {
      return res.status(404).send('Berkas tidak ditemukan.');
    }

    res.setHeader('Content-Type', media.mime_type || contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(media.data);
  } catch (err) {
    return next(err);
  }
}

async function renderProjectsList(req, res, next) {
  try {
    const [profile, projects, categories] = await Promise.all([
      profileModel.getProfile(),
      projectModel.getAllProjects(),
      projectModel.getCategories(),
    ]);

    const requestedCategory =
      typeof req.query.kategori === 'string' ? req.query.kategori.trim() : '';
    const activeCategory = categories.includes(requestedCategory) ? requestedCategory : 'all';

    const formattedProjects = projects.map((project) => ({
      ...project,
      token: encodeProjectId(project.id),
      techList: project.technologies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      safeDemoUrl: isSafeHttpUrl(project.demo_url) ? project.demo_url : null,
      safeGithubUrl: isSafeHttpUrl(project.github_url) ? project.github_url : null,
    }));

    return res.render('public/projects', {
      pageTitle:
        activeCategory === 'all'
          ? `Semua Project — ${(profile && profile.full_name) || 'Portofolio'}`
          : `${activeCategory} — Project ${(profile && profile.full_name) || 'Portofolio'}`,
      profile: profile || { full_name: 'Portofolio' },
      projects: formattedProjects,
      categories,
      activeCategory,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderProjectDetail(req, res, next) {
  try {
    const rawParam = String(req.params.id || '');
    const id = decodeProjectToken(rawParam) || parsePositiveInt(rawParam);
    if (!id) {
      return res.status(404).send('Project tidak ditemukan.');
    }

    const [profile, project, gallery, allProjects] = await Promise.all([
      profileModel.getProfile(),
      projectModel.getProjectById(id),
      projectModel.getProjectImages(id),
      projectModel.getAllProjects(),
    ]);

    if (!project) {
      return res.status(404).send('Project tidak ditemukan.');
    }

    const slides = [];
    if (project.image_path) {
      slides.push({
        url: `/media/projects/${encodeURIComponent(project.image_path)}`,
        caption: `Tampilan Utama — ${project.title}`,
      });
    }
    for (const item of gallery) {
      slides.push({
        url: `/media/projects/${encodeURIComponent(item.image_path)}`,
        caption: item.caption || `Dokumentasi ${project.title}`,
      });
    }
    if (slides.length === 0) {
      slides.push({
        url: '/images/project-placeholder.jpg',
        caption: `Dokumentasi untuk ${project.title} belum diunggah.`,
        isPlaceholder: true,
      });
    }

    const currentIndex = allProjects.findIndex((p) => p.id === project.id);
    const prevProject = currentIndex > 0
      ? { ...allProjects[currentIndex - 1], token: encodeProjectId(allProjects[currentIndex - 1].id) }
      : null;
    const nextProject =
      currentIndex >= 0 && currentIndex < allProjects.length - 1
        ? { ...allProjects[currentIndex + 1], token: encodeProjectId(allProjects[currentIndex + 1].id) }
        : null;

    const descriptionLines = String(project.description || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    return res.render('public/projectDetail', {
      pageTitle: `${project.title} — Detail Project`,
      profile: profile || { full_name: 'Portofolio' },
      project: {
        ...project,
        techList: project.technologies
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        safeDemoUrl: isSafeHttpUrl(project.demo_url) ? project.demo_url : null,
        safeGithubUrl: isSafeHttpUrl(project.github_url) ? project.github_url : null,
        descriptionLines,
      },
      slides,
      prevProject,
      nextProject,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  renderHome,
  renderProjectsList,
  renderProjectDetail,
  submitContact,
  serveMedia,
};

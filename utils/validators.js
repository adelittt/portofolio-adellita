const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

/**
 * Memastikan URL hanya menggunakan protokol http: atau https: untuk mencegah javascript: XSS.
 */
function isSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function validateContactForm(body) {
  const senderName = sanitizeText(body.sender_name);
  const senderEmail = sanitizeText(body.sender_email).toLowerCase();
  const subject = sanitizeText(body.subject);
  const messageBody = sanitizeText(body.body);

  const errors = [];

  if (!senderName || senderName.length < 2 || senderName.length > 100) {
    errors.push('Nama pengirim wajib diisi (2–100 karakter).');
  }
  if (!senderEmail || senderEmail.length > 120 || !EMAIL_REGEX.test(senderEmail)) {
    errors.push('Alamat email tidak valid.');
  }
  if (!subject || subject.length < 3 || subject.length > 150) {
    errors.push('Subjek pesan wajib diisi (3–150 karakter).');
  }
  if (!messageBody || messageBody.length < 10 || messageBody.length > 2000) {
    errors.push('Isi pesan wajib diisi (10–2000 karakter).');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      senderName,
      senderEmail,
      subject,
      body: messageBody,
    },
  };
}

function validateProfileForm(body) {
  const fullName = sanitizeText(body.full_name);
  const headline = sanitizeText(body.headline);
  const bio = sanitizeText(body.bio);
  const birthInfo = sanitizeText(body.birth_info);
  const location = sanitizeText(body.location);
  const education = sanitizeText(body.education);
  const email = sanitizeText(body.email).toLowerCase();
  const phone = sanitizeText(body.phone);
  const githubUrl = sanitizeText(body.github_url);
  const linkedinUrl = sanitizeText(body.linkedin_url);
  const instagramUrl = sanitizeText(body.instagram_url);
  const websiteUrl = sanitizeText(body.website_url);

  const errors = [];

  if (!fullName || fullName.length < 2 || fullName.length > 120) {
    errors.push('Nama lengkap wajib diisi (2–120 karakter).');
  }
  if (!headline || headline.length < 3 || headline.length > 180) {
    errors.push('Headline wajib diisi (3–180 karakter).');
  }
  if (!bio || bio.length < 10 || bio.length > 2000) {
    errors.push('Biodata singkat wajib diisi (10–2000 karakter).');
  }
  if (birthInfo.length > 120) {
    errors.push('Tempat, tanggal lahir maksimal 120 karakter.');
  }
  if (location.length > 120) {
    errors.push('Domisili maksimal 120 karakter.');
  }
  if (!education || education.length < 3 || education.length > 500) {
    errors.push('Pendidikan wajib diisi (3–500 karakter).');
  }
  if (!email || email.length > 120 || !EMAIL_REGEX.test(email)) {
    errors.push('Email kontak tidak valid.');
  }
  if (phone.length > 40) {
    errors.push('Nomor telepon maksimal 40 karakter.');
  }

  const optionalUrls = [
    ['GitHub URL', githubUrl],
    ['LinkedIn URL', linkedinUrl],
    ['Instagram URL', instagramUrl],
    ['Website URL', websiteUrl],
  ];
  for (const [label, url] of optionalUrls) {
    if (url && (url.length > 255 || !isSafeHttpUrl(url))) {
      errors.push(`${label} harus berupa URL http:// atau https:// yang valid.`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      fullName,
      headline,
      bio,
      birthInfo: birthInfo || null,
      location: location || null,
      education,
      email,
      phone: phone || null,
      githubUrl: githubUrl || null,
      linkedinUrl: linkedinUrl || null,
      instagramUrl: instagramUrl || null,
      websiteUrl: websiteUrl || null,
    },
  };
}

function validateSkillForm(body) {
  const name = sanitizeText(body.name);
  const category = sanitizeText(body.category);
  const level = Number(body.level);
  const sortOrder = body.sort_order === '' || body.sort_order === undefined ? 0 : Number(body.sort_order);

  const errors = [];

  if (!name || name.length < 1 || name.length > 80) {
    errors.push('Nama skill wajib diisi (1–80 karakter).');
  }
  if (!category || category.length < 2 || category.length > 60) {
    errors.push('Kategori skill wajib diisi (2–60 karakter).');
  }
  if (!Number.isInteger(level) || level < 1 || level > 100) {
    errors.push('Tingkat penguasaan skill harus berupa angka 1–100.');
  }
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 999) {
    errors.push('Urutan tampil harus berupa angka 0–999.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      name,
      category,
      level,
      sortOrder,
    },
  };
}

function validateProjectForm(body) {
  const title = sanitizeText(body.title);
  const category = sanitizeText(body.category);
  const shortDescription = sanitizeText(body.short_description);
  const description = sanitizeText(body.description);
  const technologies = sanitizeText(body.technologies);
  const demoUrl = sanitizeText(body.demo_url);
  const githubUrl = sanitizeText(body.github_url);
  const featured = body.featured === 'on' || body.featured === 'true';

  const errors = [];

  if (!title || title.length < 3 || title.length > 150) {
    errors.push('Judul project wajib diisi (3–150 karakter).');
  }
  if (!category || category.length < 2 || category.length > 60) {
    errors.push('Kategori project wajib diisi (2–60 karakter).');
  }
  if (!shortDescription || shortDescription.length < 10 || shortDescription.length > 260) {
    errors.push('Deskripsi singkat wajib diisi (10–260 karakter).');
  }
  if (!description || description.length < 15 || description.length > 4000) {
    errors.push('Deskripsi lengkap wajib diisi (15–4000 karakter).');
  }
  if (!technologies || technologies.length < 2 || technologies.length > 255) {
    errors.push('Daftar teknologi wajib diisi (pisahkan dengan koma, maksimal 255 karakter).');
  }
  if (demoUrl && (demoUrl.length > 255 || !isSafeHttpUrl(demoUrl))) {
    errors.push('Link Demo harus berupa URL http:// atau https:// yang valid.');
  }
  if (githubUrl && (githubUrl.length > 255 || !isSafeHttpUrl(githubUrl))) {
    errors.push('Link GitHub harus berupa URL http:// atau https:// yang valid.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      title,
      category,
      shortDescription,
      description,
      technologies,
      demoUrl: demoUrl || null,
      githubUrl: githubUrl || null,
      featured,
    },
  };
}

module.exports = {
  sanitizeText,
  isSafeHttpUrl,
  parsePositiveInt,
  validateContactForm,
  validateProfileForm,
  validateSkillForm,
  validateProjectForm,
};

-- ============================================================================
-- Schema Database: Website Portofolio Profesional Interaktif dengan Panel Admin
-- Engine: PostgreSQL 14+
-- ============================================================================

-- 1. Tabel admins (akun pengelola panel admin)
CREATE TABLE IF NOT EXISTS admins (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4b. Tabel project_images (galeri foto dokumentasi per project)
CREATE TABLE IF NOT EXISTS project_images (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    image_path VARCHAR(255) NOT NULL,
    caption VARCHAR(180),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_images_project_id ON project_images (project_id, sort_order ASC, id ASC);

-- 2. Tabel profile (single-row: id = 1, biodata, pendidikan, kontak, foto)
CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    full_name VARCHAR(120) NOT NULL,
    headline VARCHAR(180) NOT NULL,
    bio TEXT NOT NULL,
    photo_path VARCHAR(255),
    birth_info VARCHAR(120),
    location VARCHAR(120),
    education TEXT NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(40),
    github_url VARCHAR(255),
    linkedin_url VARCHAR(255),
    instagram_url VARCHAR(255),
    website_url VARCHAR(255),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel skills (daftar keahlian)
CREATE TABLE IF NOT EXISTS skills (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    category VARCHAR(60) NOT NULL,
    level SMALLINT NOT NULL DEFAULT 80 CHECK (level >= 1 AND level <= 100),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel projects (daftar karya / portofolio)
CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(60) NOT NULL,
    short_description VARCHAR(260) NOT NULL,
    description TEXT NOT NULL,
    technologies VARCHAR(255) NOT NULL,
    image_path VARCHAR(255),
    demo_url VARCHAR(255),
    github_url VARCHAR(255),
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4b. Tabel project_images (galeri foto dokumentasi per project)
CREATE TABLE IF NOT EXISTS project_images (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    image_path VARCHAR(255) NOT NULL,
    caption VARCHAR(180),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_images_project_id ON project_images (project_id, sort_order ASC, id ASC);

-- 5. Tabel experiences (pengalaman organisasi & kepanitiaan)
CREATE TABLE IF NOT EXISTS experiences (
    id SERIAL PRIMARY KEY,
    type VARCHAR(30) NOT NULL DEFAULT 'organization',
    title VARCHAR(160) NOT NULL,
    organization VARCHAR(180) NOT NULL,
    period VARCHAR(80) NOT NULL,
    location VARCHAR(120),
    description TEXT NOT NULL,
    highlights VARCHAR(255),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabel messages (pesan dari formulir kontak publik)
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    sender_name VARCHAR(100) NOT NULL,
    sender_email VARCHAR(120) NOT NULL,
    subject VARCHAR(150) NOT NULL,
    body TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabel session (penyimpanan sesi express-session via connect-pg-simple)
CREATE TABLE IF NOT EXISTS "session" (
    "sid" VARCHAR NOT NULL COLLATE "default",
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,
    CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
) WITH (OIDS = FALSE);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");

-- Indeks tambahan untuk performa query
CREATE INDEX IF NOT EXISTS idx_projects_category ON projects (category);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_skills_sort_order ON skills (sort_order ASC, id ASC);

-- ============================================================================
-- DATA CONTOH (Idempoten — aman dijalankan berulang kali)
-- ============================================================================

-- Data contoh profil (id = 1)
INSERT INTO profile (
    id,
    full_name,
    headline,
    bio,
    photo_path,
    birth_info,
    location,
    education,
    email,
    phone,
    github_url,
    linkedin_url,
    instagram_url,
    website_url
)
VALUES (
    1,
    'Adelia Pratama',
    'Full-Stack Web Developer & Arsitek Sistem Backend',
    'Saya adalah pengembang web full-stack yang berfokus membangun aplikasi web yang cepat, aman, dan mudah dirawat. Berpengalaman merancang REST API, arsitektur database relasional PostgreSQL, serta antarmuka responsif yang ramah pengguna.',
    NULL,
    'Bandung, 14 Mei 2001',
    'Bandung, Indonesia',
    'S1 Teknik Informatika — Institut Teknologi Nusantara (2019–2023) | IPK 3.87',
    'adelia.pratama@example.com',
    '+62 812-0000-1234',
    'https://github.com/adeliapratama',
    'https://linkedin.com/in/adeliapratama',
    'https://instagram.com/adeliapratama',
    'https://adeliapratama.example.com'
)
ON CONFLICT (id) DO NOTHING;

-- Data contoh skills (hanya insert jika tabel masih kosong)
INSERT INTO skills (name, category, level, sort_order)
SELECT v.name, v.category, v.level, v.sort_order
FROM (
    VALUES
        ('Node.js & Express.js', 'Backend', 92, 1),
        ('PostgreSQL & Desain Skema', 'Database', 90, 2),
        ('JavaScript (ES2023+)', 'Frontend', 88, 3),
        ('HTML5, CSS3 & Desain Responsif', 'Frontend', 90, 4),
        ('Keamanan Web (OWASP, CSRF, Auth)', 'Keamanan', 85, 5),
        ('Git, Docker & Linux Server', 'DevOps', 82, 6)
) AS v(name, category, level, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM skills);

-- Data contoh projects (hanya insert jika tabel masih kosong)
INSERT INTO projects (
    title,
    category,
    short_description,
    description,
    technologies,
    image_path,
    demo_url,
    github_url,
    featured
)
SELECT v.title, v.category, v.short_description, v.description, v.technologies, v.image_path, v.demo_url, v.github_url, v.featured
FROM (
    VALUES
        (
            'Sistem Manajemen Inventaris Gudang',
            'Web App',
            'Aplikasi pelacakan stok barang real-time dengan laporan mutasi otomatis dan hak akses berbasis peran.',
            'Aplikasi web full-stack untuk membantu UMKM dan distributor memantau keluar-masuk barang di banyak gudang. Dilengkapi fitur peringatan stok minimum, ekspor laporan PDF/CSV, riwayat audit pengguna, serta autentikasi sesi aman di PostgreSQL.',
            'Node.js, Express.js, PostgreSQL, EJS, Chart.js',
            NULL,
            'https://demo-inventaris.example.com',
            'https://github.com/adeliapratama/inventaris-gudang',
            TRUE
        ),
        (
            'API Gateway Pembayaran & Webhook',
            'Backend & API',
            'Layanan REST API terintegrasi untuk pemrosesan tagihan, verifikasi tanda tangan webhook, dan idempotency.',
            'Dirancang untuk menangani ribuan transaksi harian dengan mekanisme retry eksponensial, pencatatan audit log terstruktur, rate limiting per klien, serta validasi payload ketat untuk mencegah serangan replay.',
            'Node.js, Express.js, PostgreSQL, Redis, Docker',
            NULL,
            'https://api-docs.example.com',
            'https://github.com/adeliapratama/payment-gateway-api',
            TRUE
        ),
        (
            'Portal Akademik & Jadwal Kuliah',
            'Web App',
            'Platform portal mahasiswa untuk KRS online, jadwal kuliah interaktif, dan pengumuman kampus.',
            'Portal akademik yang memudahkan mahasiswa dan dosen mengelola kelas, presensi, serta pengumpulan tugas. Dibangun dengan fokus pada kecepatan muat halaman, aksesibilitas keyboard, dan tampilan responsif di perangkat seluler.',
            'Express.js, PostgreSQL, Vanilla JS, CSS Grid',
            NULL,
            'https://portal-kampus.example.com',
            'https://github.com/adeliapratama/portal-akademik',
            FALSE
        ),
        (
            'Sistem Desain UI Dashboard Analitik',
            'UI/UX',
            'Perpustakaan komponen antarmuka mode terang dan gelap untuk aplikasi dashboard perusahaan.',
            'Merancang sistem desain modular berbasis CSS Custom Properties dengan rasio kontras WCAG AA, komponen tabel responsif, modal aksesibel, dan panduan tipografi untuk konsistensi tim frontend.',
            'CSS3, Design Tokens, Vanilla JS, Figma',
            NULL,
            'https://design-system.example.com',
            'https://github.com/adeliapratama/ui-analytics-kit',
            FALSE
        )
) AS v(title, category, short_description, description, technologies, image_path, demo_url, github_url, featured)
WHERE NOT EXISTS (SELECT 1 FROM projects);

-- Data contoh messages (hanya insert jika tabel masih kosong)
INSERT INTO messages (sender_name, sender_email, subject, body, is_read)
SELECT v.sender_name, v.sender_email, v.subject, v.body, v.is_read
FROM (
    VALUES
        (
            'Budi Santoso',
            'budi.santoso@example.com',
            'Tawaran Kolaborasi Proyek Web',
            'Halo Adelia, kami tertarik dengan portofolio sistem inventaris Anda. Apakah tersedia untuk diskusi proyek aplikasi internal perusahaan bulan depan?',
            FALSE
        ),
        (
            'Rina Kusuma',
            'rina.kusuma@example.com',
            'Undangan Pembicara Workshop Backend',
            'Selamat siang, kami dari komunitas developer Bandung ingin mengundang Anda sebagai pemateri topik keamanan aplikasi Node.js & PostgreSQL.',
            TRUE
        )
) AS v(sender_name, sender_email, subject, body, is_read)
WHERE NOT EXISTS (SELECT 1 FROM messages);

# Website Portofolio Profesional Interaktif dengan Panel Admin

Aplikasi web portofolio profesional berbasis **Node.js + Express.js + PostgreSQL + EJS** dengan pola arsitektur **MVC**, antarmuka responsif (mode gelap & terang), serta **Panel Admin** yang dilindungi autentikasi sesi PostgreSQL, CSRF, rate limiting, dan validasi upload ketat.

## Fitur Utama

### Halaman Publik (`/`)
- **Hero**: Foto profil, nama, headline, tombol "Lihat Project" dan "Hubungi Saya".
- **Tentang Saya**: Biodata singkat, pendidikan, dan daftar skill per kategori dengan tingkat penguasaan.
- **Project**: Kartu project lengkap dengan gambar, judul, deskripsi singkat, badge teknologi, link Demo & GitHub, filter kategori interaktif, dan modal detail.
- **Kontak**: Informasi email, media sosial, serta formulir kirim pesan yang tersimpan ke PostgreSQL.
- **Interaktivitas**: Navbar smooth scroll, toggle mode gelap/terang, animasi muncul saat scroll, responsif di HP, tablet, dan desktop.

### Panel Admin (`/admin`)
- **Login & Logout**: Sesi tersimpan di PostgreSQL (`connect-pg-simple`), password di-hash dengan `bcrypt`, dilindungi rate limiter dan CSRF token.
- **Dashboard**: Ringkasan jumlah project, total pesan masuk, dan pesan belum dibaca.
- **Edit Foto Profil**: Upload gambar JPG/PNG/WEBP (maksimal 2 MB) dengan pratinjau sebelum disimpan.
- **Edit Biodata, Skill, dan Kontak**: Kelola profil, kontak, media sosial, serta tambah/hapus skill.
- **Manajemen Project (CRUD)**: Tambah, lihat, edit, dan hapus project beserta gambarnya dengan modal konfirmasi sebelum hapus.
- **Pesan Masuk**: Lihat detail pesan, tandai sudah dibaca, dan hapus pesan.

## Prasyarat
- **Node.js** v18.17+ (disarankan v20 LTS)
- **PostgreSQL** 14+

## Cara Instalasi & Setup Database

### 1. Instal Dependensi
```bash
cd portfolio-express
npm install
```

### 2. Buat Database & User Khusus (Prinsip Least Privilege)
Masuk ke PostgreSQL sebagai superuser (`psql -U postgres`), lalu jalankan:
```sql
CREATE USER portfolio_user WITH PASSWORD 'ganti_dengan_password_db_yang_kuat';
CREATE DATABASE portfolio_db OWNER portfolio_user;
\c portfolio_db
GRANT ALL PRIVILEGES ON SCHEMA public TO portfolio_user;
```

### 3. Konfigurasi File `.env`
Salin `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Isi seluruh nilai di `.env`, terutama `DB_PASSWORD`, `SESSION_SECRET`, dan `ADMIN_PASSWORD`.
Untuk membuat `SESSION_SECRET` acak 64 karakter hex:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Jalankan Skema Database & Data Contoh
```bash
psql -h 127.0.0.1 -U portfolio_user -d portfolio_db -f sql/schema.sql
```

### 5. Buat Akun Admin (Seed)
```bash
npm run seed:admin
```

## Menjalankan Aplikasi

Mode pengembangan (auto-reload):
```bash
npm run dev
```

Mode produksi:
```bash
NODE_ENV=production npm start
```

Secara default aplikasi berjalan di `http://127.0.0.1:3000`.
- Halaman Publik: `http://127.0.0.1:3000/`
- Panel Admin: `http://127.0.0.1:3000/admin/login`

## Pengujian
Panduan dan skenario pengujian fungsional serta keamanan akan dijalankan dan diverifikasi pada **Tahap 5 (Pengujian)**, meliputi:
1. Akses halaman publik, filter kategori, modal detail, mode gelap/terang, dan pengiriman pesan kontak.
2. Proteksi route `/admin` tanpa login (redirect ke `/admin/login`), rate limit login, dan validasi CSRF.
3. Login/logout admin serta verifikasi sesi tersimpan di tabel `session` PostgreSQL.
4. Upload foto profil (JPG/PNG/WEBP <= 2 MB, penolakan tipe/ukuran tidak valid), edit biodata/skill/kontak, CRUD project, serta kelola pesan masuk.

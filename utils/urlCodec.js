const crypto = require('crypto');

const SECRET = process.env.SESSION_SECRET || 'portofolio-adellita-url-codec-v1';
const AES_KEY = crypto.createHash('sha256').update(`url-key:${SECRET}`).digest();

/**
 * Mengenkripsi ID numerik proyek menjadi token URL-safe (AES-256-CTR + HMAC-SHA256)
 * sehingga tautan proyek tidak mengekspos ID mentah dan tetap dapat di-bookmark.
 */
function encodeProjectId(id) {
  const num = Number.parseInt(String(id), 10);
  if (!Number.isInteger(num) || num <= 0) {
    return '';
  }

  const plaintext = Buffer.from(String(num), 'utf8');
  const ivSeed = crypto
    .createHmac('sha256', AES_KEY)
    .update(`proj-iv-seed:${num}`)
    .digest()
    .subarray(0, 8);
  const iv = Buffer.concat([ivSeed, Buffer.alloc(8, 0)]);

  const cipher = crypto.createCipheriv('aes-256-ctr', AES_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const mac = crypto
    .createHmac('sha256', AES_KEY)
    .update(iv)
    .update(encrypted)
    .digest()
    .subarray(0, 8);

  return Buffer.concat([ivSeed, mac, encrypted]).toString('base64url');
}

/**
 * Mendekripsi token URL-safe menjadi ID numerik proyek.
 * Mengembalikan null jika token tidak valid atau telah dimodifikasi.
 */
function decodeProjectToken(token) {
  if (typeof token !== 'string' || !token || token.length > 128) {
    return null;
  }

  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 17) return null;

    const ivSeed = raw.subarray(0, 8);
    const mac = raw.subarray(8, 16);
    const encrypted = raw.subarray(16);

    const iv = Buffer.concat([ivSeed, Buffer.alloc(8, 0)]);
    const expectedMac = crypto
      .createHmac('sha256', AES_KEY)
      .update(iv)
      .update(encrypted)
      .digest()
      .subarray(0, 8);

    if (!crypto.timingSafeEqual(mac, expectedMac)) {
      return null;
    }

    const decipher = crypto.createDecipheriv('aes-256-ctr', AES_KEY, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const num = Number.parseInt(decrypted, 10);
    if (!Number.isInteger(num) || num <= 0 || String(num) !== decrypted) {
      return null;
    }
    return num;
  } catch {
    return null;
  }
}

module.exports = {
  encodeProjectId,
  decodeProjectToken,
};

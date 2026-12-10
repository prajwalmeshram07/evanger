const crypto = require('crypto');
const QRCode = require('qrcode');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function getEncryptionKey() {
  const secret = process.env.CLAIM_TOKEN_SECRET || process.env.JWT_SECRET || 'evanger-local-secret';
  return crypto.createHash('sha256').update(secret).digest();
}

exports.normalizeToken = (token) => {
  if (!token || typeof token !== 'string') return '';
  return token.trim().toUpperCase();
};

exports.generateClaimToken = () => {
  const bytes = crypto.randomBytes(10);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += ALPHABET[bytes[i] % ALPHABET.length];
    part2 += ALPHABET[bytes[i + 4] % ALPHABET.length];
  }
  return `EVG-LF-${part1}-${part2}`;
};

exports.hashClaimToken = (token) => {
  const normalized = exports.normalizeToken(token);
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

exports.maskClaimToken = (token) => {
  const normalized = exports.normalizeToken(token);
  const parts = normalized.split('-');
  if (parts.length === 4) {
    return `${parts[0]}-${parts[1]}-••••-${parts[3]}`;
  }
  return 'EVG-LF-••••';
};

exports.encryptClaimToken = (token) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
};

exports.decryptClaimToken = (payload) => {
  if (!payload || typeof payload !== 'string') return null;
  const parts = payload.split(':');
  if (parts.length !== 3) return null;
  try {
    const [ivHex, tagHex, encHex] = parts;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encHex, 'hex')),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
};

exports.generateClaimQRCode = async (token) => {
  try {
    return await QRCode.toDataURL(token, {
      width: 260,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('QR generation failed:', err.message);
    return null;
  }
};

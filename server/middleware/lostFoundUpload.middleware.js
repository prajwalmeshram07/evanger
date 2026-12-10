const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const path = require('path');

const uploadDir = path.join(__dirname, '../public/uploads/lost-found');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXT.has(ext) ? ext : '.jpg';
    const rand = crypto.randomBytes(6).toString('hex');
    cb(null, `lf-${Date.now()}-${rand}${safeExt}`);
  }
});

function checkFileType(file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_EXT.has(ext) && ALLOWED_MIME.has(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new Error('Only JPG, JPEG, PNG, and WEBP images are allowed (max 5MB each).'));
}

const uploadLostFoundImages = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
    files: 5
  },
  fileFilter(req, file, cb) {
    checkFileType(file, cb);
  }
});

// Verify actual file magic bytes so renamed non-image files are rejected
function isValidImageSignature(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    // WEBP: RIFF....WEBP
    if (
      bytesRead >= 12 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function cleanupUploadedFiles(files = []) {
  for (const f of files) {
    if (f?.path && fs.existsSync(f.path)) {
      try {
        fs.unlinkSync(f.path);
      } catch {
        // ignore cleanup error
      }
    }
  }
}

function validateUploadedImages(files = []) {
  if (!Array.isArray(files) || files.length === 0) {
    return { valid: false, error: 'At least one photograph is required.' };
  }
  for (const file of files) {
    if (!isValidImageSignature(file.path)) {
      cleanupUploadedFiles(files);
      return { valid: false, error: `Invalid or corrupted image file: ${file.originalname}` };
    }
  }
  return { valid: true };
}

module.exports = {
  uploadLostFoundImages,
  validateUploadedImages,
  cleanupUploadedFiles,
  uploadDir
};

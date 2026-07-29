const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Allowed MIME types
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Set up storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname).toLowerCase());
  },
});

// File filter – validate MIME type
const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', `File type ${file.mimetype} not allowed`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_VIDEO_SIZE }, // Highest limit; images checked post-upload
});

// Helper to validate size after upload and delete if too large
function enforceImageSizeLimit(file) {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype) && file.size > MAX_IMAGE_SIZE) {
    fs.unlink(file.path, () => {});
    return false;
  }
  return true;
}

// POST /upload — single file
router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  if (!enforceImageSizeLimit(req.file)) {
    return res.status(413).json({ message: `Image too large. Max size is ${MAX_IMAGE_SIZE / 1024 / 1024}MB` });
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ message: 'File uploaded successfully', url: fileUrl });
});

// POST /upload/multiple — up to 5 files
router.post('/multiple', upload.array('files', 5), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: 'No files uploaded' });
  }

  const results = [];
  const errors = [];

  for (const file of req.files) {
    if (!enforceImageSizeLimit(file)) {
      errors.push(`${file.originalname} is too large (max ${MAX_IMAGE_SIZE / 1024 / 1024}MB for images)`);
    } else {
      results.push(`/uploads/${file.filename}`);
    }
  }

  if (results.length === 0) {
    return res.status(413).json({ message: 'All files rejected', errors });
  }

  res.json({
    message: 'Files uploaded',
    urls: results,
    errors: errors.length > 0 ? errors : undefined,
  });
});

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: `File too large. Max video size is ${MAX_VIDEO_SIZE / 1024 / 1024}MB` });
    }
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

module.exports = router;

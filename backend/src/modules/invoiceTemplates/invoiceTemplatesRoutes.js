const express = require('express');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');
const authMiddleware = require('../../middleware/auth');
const requireSuperAdmin = require('../../middleware/superAdmin');
const controller = require('./invoiceTemplatesController');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', '..', '..', 'uploads', 'logos');
fs.ensureDirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-z0-9.\-_]/gi, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

router.get('/', authMiddleware, controller.getTemplates);
router.get('/default', authMiddleware, controller.getDefaultTemplate);
router.get('/:id', authMiddleware, controller.getTemplateById);

router.post('/save', authMiddleware, requireSuperAdmin, controller.saveTemplate);
router.post('/:id/duplicate', authMiddleware, requireSuperAdmin, controller.duplicateTemplate);
router.post('/:id/default', authMiddleware, requireSuperAdmin, controller.setDefaultTemplateById);

// Logo Upload Endpoint matching legacy route
router.post('/upload-logo', authMiddleware, requireSuperAdmin, upload.single('logo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Logo file is required' });
  }
  res.json({
    message: 'Logo uploaded successfully',
    logo_path: `/uploads/logos/${req.file.filename}`,
    original_name: req.file.originalname,
  });
});

module.exports = router;

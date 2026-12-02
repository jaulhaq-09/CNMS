const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const settingsUploadDir = path.join(__dirname, '..', '..', 'uploads', 'settings');
fs.mkdirSync(settingsUploadDir, { recursive: true });

const settingsUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, settingsUploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      cb(null, `page-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  fileFilter: (req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, or WEBP images are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
});

router.get('/', authenticate, settingsController.getSettings);
router.put('/', authenticate, authorize('SUPER_ADMIN'), settingsController.updateSettings);
router.post(
  '/upload-page',
  authenticate,
  authorize('SUPER_ADMIN'),
  settingsUpload.single('file'),
  settingsController.uploadPageImage
);

module.exports = router;
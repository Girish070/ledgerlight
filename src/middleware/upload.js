'use strict';

const multer = require('multer');
const path = require('path');
const env = require('../config/env');
const { AppError } = require('./errorHandler');

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedMimes = new Set([
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'text/plain',
  ]);
  if (ext !== '.csv' && !allowedMimes.has(file.mimetype)) {
    return cb(new AppError('Only .csv files are accepted', 400));
  }
  return cb(null, true);
}

const uploadCsv = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.csvMaxFileMb * 1024 * 1024,
    files: 1,
  },
});

module.exports = { uploadCsv };

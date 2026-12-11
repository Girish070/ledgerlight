'use strict';

const express = require('express');
const {
  getSales,
  getAnalyticsSummary,
  uploadSalesCsv,
  loadSampleForUser,
  listBatches,
  clearSales,
} = require('../controllers/salesController');
const { requireAuth } = require('../middleware/auth');
const { validateSalesQuery } = require('../middleware/validate');
const { uploadCsv } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(requireAuth);

router.get('/', validateSalesQuery, getSales);
router.get('/summary', getAnalyticsSummary);
router.get('/batches', listBatches);
router.post('/upload', uploadLimiter, uploadCsv.single('file'), uploadSalesCsv);
router.post('/seed-sample', uploadLimiter, loadSampleForUser);
router.delete('/', clearSales);

module.exports = router;

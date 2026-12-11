'use strict';

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { parse } = require('csv-parse/sync');
const Sale = require('../models/Sale');
const UploadBatch = require('../models/UploadBatch');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

function parseFlexibleDate(val) {
  const s = String(val == null ? '' : val).trim();
  if (!s) return null;
  const slashMatch = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (slashMatch) {
    const d = new Date(Date.UTC(+slashMatch[3], +slashMatch[2] - 1, +slashMatch[1]));
    return d.getUTCMonth() === +slashMatch[2] - 1 ? d : null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function parseNumber(val, fallback = NaN) {
  const n = parseFloat(String(val == null ? '' : val).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
}

function pickField(record, patterns) {
  const keys = Object.keys(record);
  for (const re of patterns) {
    const found = keys.find((k) => re.test(k));
    if (found !== undefined) return record[found];
  }
  return undefined;
}

function buildUserFilter(userId, query) {
  const filter = { userId: new mongoose.Types.ObjectId(userId) };
  if (query.product) filter.product = query.product;
  if (query.region) filter.region = query.region;
  if (query.category) filter.category = query.category;
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }
  return filter;
}

async function ingestCsvText({ userId, csvText, filename, source, replaceExisting }) {
  let records;
  try {
    records = parse(csvText.replace(/^\uFEFF/, ''), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch (err) {
    throw new AppError(`Invalid CSV format: ${err.message}`, 400);
  }

  if (!records.length) {
    throw new AppError('CSV file contains no data rows', 400);
  }

  const ownerId = new mongoose.Types.ObjectId(userId);
  if (replaceExisting) {
    await Sale.deleteMany({ userId: ownerId });
  }

  const batch = await UploadBatch.create({
    userId: ownerId,
    filename,
    source,
    totalRows: records.length,
  });

  const docs = [];
  let skipped = 0;

  for (const row of records) {
    const date = parseFlexibleDate(pickField(row, [/^date$/i, /date|time|day/i]));
    const revenue = parseNumber(pickField(row, [/^revenue$/i, /revenue|sales|amount|total|turnover/i]));
    if (!date || Number.isNaN(revenue)) {
      skipped += 1;
      continue;
    }

    docs.push({
      userId: ownerId,
      orderId: pickField(row, [/order.?id|invoice/i]) || undefined,
      date,
      product: String(pickField(row, [/product|item|sku|title/i]) || 'Uncategorized'),
      category: String(pickField(row, [/category|dept/i]) || 'General'),
      region: String(pickField(row, [/region|state|city|country|branch|zone/i]) || 'Unspecified'),
      salesRep: String(pickField(row, [/rep|owner|agent/i]) || 'Unassigned'),
      units: parseNumber(pickField(row, [/units|qty|quantity/i]), 1),
      unitPrice: parseNumber(pickField(row, [/unit.?price|price/i]), revenue),
      revenue,
      paymentMethod: String(pickField(row, [/payment/i]) || 'Unknown'),
      customerSegment: String(pickField(row, [/segment|tier/i]) || 'Standard'),
      batchId: batch._id,
    });
  }

  const chunkSize = 500;
  let inserted = 0;
  for (let i = 0; i < docs.length; i += chunkSize) {
    const chunk = docs.slice(i, i + chunkSize);
    const resInsert = await Sale.insertMany(chunk, { ordered: false });
    inserted += resInsert.length;
  }

  batch.insertedRows = inserted;
  batch.skippedRows = skipped;
  await batch.save();

  return {
    batchId: batch._id,
    filename: batch.filename,
    totalRows: records.length,
    insertedRows: inserted,
    skippedRows: skipped,
  };
}

const getSales = asyncHandler(async (req, res) => {
  const filter = buildUserFilter(req.user.id, req.query);
  const { page, limit } = req.pagination;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Sale.find(filter).sort({ date: -1 }).skip(skip).limit(limit).lean(),
    Sale.countDocuments(filter),
  ]);

  res.json({
    data: items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  });
});

const getAnalyticsSummary = asyncHandler(async (req, res) => {
  const filter = buildUserFilter(req.user.id, req.query);

  const [summary] = await Sale.aggregate([
    { $match: filter },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: '$revenue' },
              totalUnits: { $sum: '$units' },
              orders: { $sum: 1 },
              minDate: { $min: '$date' },
              maxDate: { $max: '$date' },
            },
          },
        ],
        monthly: [
          {
            $group: {
              _id: {
                year: { $year: '$date' },
                month: { $month: '$date' },
              },
              revenue: { $sum: '$revenue' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { '_id.year': 1, '_id.month': 1 } },
        ],
        products: [
          {
            $group: {
              _id: '$product',
              revenue: { $sum: '$revenue' },
              units: { $sum: '$units' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1 } },
        ],
        regions: [
          {
            $group: {
              _id: '$region',
              revenue: { $sum: '$revenue' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1 } },
        ],
      },
    },
  ]);

  const totals = summary.totals[0] || {
    totalRevenue: 0,
    totalUnits: 0,
    orders: 0,
    minDate: null,
    maxDate: null,
  };

  const totalProdRev = summary.products.reduce((acc, p) => acc + p.revenue, 0) || 1;
  let cumulative = 0;
  const productsWithABC = summary.products.map((p) => {
    const cls = cumulative / totalProdRev < 0.8 ? 'A' : cumulative / totalProdRev < 0.95 ? 'B' : 'C';
    cumulative += p.revenue;
    return {
      product: p._id,
      revenue: Number(p.revenue.toFixed(2)),
      units: p.units,
      orders: p.orders,
      sharePct: Number(((p.revenue / totalProdRev) * 100).toFixed(2)),
      abcClass: cls,
    };
  });

  res.json({
    totals: {
      totalRevenue: Number(totals.totalRevenue.toFixed(2)),
      totalUnits: totals.totalUnits,
      orders: totals.orders,
      avgOrderValue: totals.orders ? Number((totals.totalRevenue / totals.orders).toFixed(2)) : 0,
      minDate: totals.minDate,
      maxDate: totals.maxDate,
    },
    monthly: summary.monthly.map((m) => ({
      year: m._id.year,
      month: m._id.month,
      revenue: Number(m.revenue.toFixed(2)),
      orders: m.orders,
    })),
    products: productsWithABC,
    regions: summary.regions.map((r) => ({
      region: r._id,
      revenue: Number(r.revenue.toFixed(2)),
      orders: r.orders,
    })),
  });
});

const uploadSalesCsv = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new AppError('No CSV file provided under field name "file"', 400);
  }

  const replaceExisting = String(req.query.replace || 'true').toLowerCase() === 'true';
  const result = await ingestCsvText({
    userId: req.user.id,
    csvText: req.file.buffer.toString('utf8'),
    filename: req.file.originalname,
    source: 'csv_upload',
    replaceExisting,
  });

  res.status(201).json({
    message: 'CSV imported into your MongoDB workspace successfully',
    ...result,
  });
});

const loadSampleForUser = asyncHandler(async (req, res) => {
  const csvPath = path.join(__dirname, '..', '..', 'data', 'sample_sales_data.csv');
  if (!fs.existsSync(csvPath)) {
    throw new AppError('Sample CSV file not found on server', 404);
  }
  const csvText = fs.readFileSync(csvPath, 'utf8');
  const result = await ingestCsvText({
    userId: req.user.id,
    csvText,
    filename: 'sample_sales_data.csv',
    source: 'sample_load',
    replaceExisting: true,
  });

  res.status(201).json({
    message: 'Sample dataset loaded into your workspace',
    ...result,
  });
});

const listBatches = asyncHandler(async (req, res) => {
  const batches = await UploadBatch.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(25)
    .lean();
  res.json({ data: batches });
});

const clearSales = asyncHandler(async (req, res) => {
  const result = await Sale.deleteMany({ userId: req.user.id });
  res.json({
    message: 'Your sales records have been cleared',
    deletedCount: result.deletedCount,
  });
});

module.exports = {
  getSales,
  getAnalyticsSummary,
  uploadSalesCsv,
  loadSampleForUser,
  listBatches,
  clearSales,
};

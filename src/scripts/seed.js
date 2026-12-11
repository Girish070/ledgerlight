'use strict';

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { parse } = require('csv-parse/sync');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Sale = require('../models/Sale');
const UploadBatch = require('../models/UploadBatch');

const DEMO_EMAIL = 'demo@ledgerlight.example';
const DEMO_PASS = 'DemoPass123';

async function runSeed() {
  const shouldClear = process.argv.includes('--clear');
  const csvPath = path.join(__dirname, '..', '..', 'data', 'sample_sales_data.csv');

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found at ${csvPath}`);
  }

  await connectDB();

  let demoUser = await User.findOne({ email: DEMO_EMAIL });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash(DEMO_PASS, 12);
    demoUser = await User.create({
      name: 'Demo Analyst',
      email: DEMO_EMAIL,
      company: 'Ledgerlight Demo Co.',
      passwordHash,
      role: 'user',
    });
    console.log(`Created demo account: ${DEMO_EMAIL} / ${DEMO_PASS}`);
  }

  if (shouldClear) {
    const deleted = await Sale.deleteMany({ userId: demoUser._id });
    console.log(`Cleared ${deleted.deletedCount} existing demo sales records.`);
  }

  const raw = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const records = parse(raw, { columns: true, skip_empty_lines: true, trim: true });

  const batch = await UploadBatch.create({
    userId: demoUser._id,
    filename: 'sample_sales_data.csv',
    source: 'seed_script',
    totalRows: records.length,
  });

  const docs = records.map((r) => ({
    userId: demoUser._id,
    orderId: r.OrderID,
    date: new Date(`${r.Date}T00:00:00.000Z`),
    product: r.Product,
    category: r.Category,
    region: r.Region,
    salesRep: r.SalesRep,
    units: Number(r.Units) || 1,
    unitPrice: Number(r.UnitPrice) || 0,
    revenue: Number(r.Revenue) || 0,
    paymentMethod: r.PaymentMethod,
    customerSegment: r.CustomerSegment,
    batchId: batch._id,
  }));

  const chunkSize = 500;
  let inserted = 0;
  for (let i = 0; i < docs.length; i += chunkSize) {
    const res = await Sale.insertMany(docs.slice(i, i + chunkSize), { ordered: false });
    inserted += res.length;
  }

  batch.insertedRows = inserted;
  await batch.save();

  console.log(`Seeded ${inserted} sales records for ${DEMO_EMAIL} (batch ${batch._id}).`);
  console.log(`Sign in with -> Email: ${DEMO_EMAIL} | Password: ${DEMO_PASS}`);
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});

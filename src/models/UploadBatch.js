'use strict';

const mongoose = require('mongoose');

const uploadBatchSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      enum: ['csv_upload', 'seed_script', 'sample_load', 'api'],
      default: 'csv_upload',
    },
    totalRows: {
      type: Number,
      default: 0,
    },
    insertedRows: {
      type: Number,
      default: 0,
    },
    skippedRows: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model('UploadBatch', uploadBatchSchema);

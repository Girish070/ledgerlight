'use strict';

const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderId: {
      type: String,
      trim: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    product: {
      type: String,
      trim: true,
      default: 'Uncategorized',
      index: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      index: true,
    },
    region: {
      type: String,
      trim: true,
      default: 'Unspecified',
      index: true,
    },
    salesRep: {
      type: String,
      trim: true,
      default: 'Unassigned',
    },
    units: {
      type: Number,
      default: 1,
      min: 0,
    },
    unitPrice: {
      type: Number,
      default: 0,
    },
    revenue: {
      type: Number,
      required: true,
    },
    paymentMethod: {
      type: String,
      trim: true,
      default: 'Unknown',
    },
    customerSegment: {
      type: String,
      trim: true,
      default: 'Standard',
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadBatch',
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

saleSchema.index({ userId: 1, date: 1, region: 1, product: 1 });

module.exports = mongoose.model('Sale', saleSchema);

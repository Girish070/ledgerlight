'use strict';

const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    company: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    topic: {
      type: String,
      enum: ['general', 'enterprise', 'support', 'integration', 'partnership'],
      default: 'general',
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high'],
      default: 'normal',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ['new', 'in_review', 'resolved'],
      default: 'new',
      index: true,
    },
    ipAddress: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model('ContactMessage', contactMessageSchema);

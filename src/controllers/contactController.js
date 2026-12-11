'use strict';

const crypto = require('crypto');
const ContactMessage = require('../models/ContactMessage');
const { asyncHandler } = require('../middleware/errorHandler');

const createContactMessage = asyncHandler(async (req, res) => {
  const ticketId = `LL-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const doc = await ContactMessage.create({
    ...req.body,
    ticketId,
    ipAddress: req.ip || '',
  });

  res.status(201).json({
    message: 'Thank you for reaching out. Your inquiry has been logged.',
    ticketId: doc.ticketId,
    createdAt: doc.createdAt,
  });
});

const listContactMessages = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '50', 10) || 50, 200);
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json({ data: messages });
});

module.exports = {
  createContactMessage,
  listContactMessages,
};

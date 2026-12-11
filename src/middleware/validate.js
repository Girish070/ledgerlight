'use strict';

const { AppError } = require('./errorHandler');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_TOPICS = new Set(['general', 'enterprise', 'support', 'integration', 'partnership']);
const ALLOWED_PRIORITIES = new Set(['low', 'normal', 'high']);

function validateRegisterPayload(req, _res, next) {
  const { name, email, password, company = '' } = req.body || {};
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
    errors.push('name must be between 2 and 120 characters');
  }
  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    errors.push('email must be a valid email address');
  }
  if (!password || typeof password !== 'string' || password.length < 8 || password.length > 128) {
    errors.push('password must be between 8 and 128 characters');
  } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    errors.push('password must include at least one letter and one number');
  }
  if (typeof company !== 'string' || company.trim().length > 120) {
    errors.push('company must be 120 characters or fewer');
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.body = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    company: company.trim(),
  };
  return next();
}

function validateLoginPayload(req, _res, next) {
  const { email, password } = req.body || {};
  const errors = [];

  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    errors.push('email must be a valid email address');
  }
  if (!password || typeof password !== 'string' || password.length < 1) {
    errors.push('password is required');
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.body = {
    email: email.trim().toLowerCase(),
    password,
  };
  return next();
}

function validateContactPayload(req, _res, next) {
  const { name, email, company = '', topic = 'general', priority = 'normal', message } = req.body || {};
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
    errors.push('name must be between 2 and 120 characters');
  }
  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    errors.push('email must be a valid email address');
  }
  if (typeof company !== 'string' || company.trim().length > 120) {
    errors.push('company must be 120 characters or fewer');
  }
  if (!ALLOWED_TOPICS.has(topic)) {
    errors.push('topic must be one of: general, enterprise, support, integration, partnership');
  }
  if (!ALLOWED_PRIORITIES.has(priority)) {
    errors.push('priority must be one of: low, normal, high');
  }
  if (!message || typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 3000) {
    errors.push('message must be between 10 and 3000 characters');
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.body = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    company: company.trim(),
    topic,
    priority,
    message: message.trim(),
  };
  return next();
}

function validateSalesQuery(req, _res, next) {
  const { page = '1', limit = '100', startDate, endDate } = req.query;
  const parsedPage = parseInt(page, 10);
  const parsedLimit = parseInt(limit, 10);

  if (!Number.isFinite(parsedPage) || parsedPage < 1) {
    return next(new AppError('page must be a positive integer', 400));
  }
  if (!Number.isFinite(parsedLimit) || parsedLimit < 1 || parsedLimit > 5000) {
    return next(new AppError('limit must be between 1 and 5000', 400));
  }
  if (startDate && Number.isNaN(Date.parse(startDate))) {
    return next(new AppError('startDate must be a valid ISO date', 400));
  }
  if (endDate && Number.isNaN(Date.parse(endDate))) {
    return next(new AppError('endDate must be a valid ISO date', 400));
  }

  req.pagination = { page: parsedPage, limit: parsedLimit };
  return next();
}

module.exports = {
  validateRegisterPayload,
  validateLoginPayload,
  validateContactPayload,
  validateSalesQuery,
};

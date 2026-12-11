'use strict';

const helmet = require('helmet');
const cors = require('cors');
const env = require('../config/env');

function stripNoSqlOperators(value) {
  if (Array.isArray(value)) {
    return value.map(stripNoSqlOperators);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) {
        continue;
      }
      clean[k] = stripNoSqlOperators(v);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.replace(/\0/g, '').trim();
  }
  return value;
}

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripNoSqlOperators(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripNoSqlOperators(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripNoSqlOperators(req.params);
  }
  next();
}

const helmetMiddleware = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
});

const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS policy'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Request-ID'],
  credentials: true,
});

module.exports = {
  helmetMiddleware,
  corsMiddleware,
  sanitizeRequest,
};

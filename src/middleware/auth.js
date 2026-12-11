'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('./errorHandler');

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

function requireAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError('Authentication required. Please sign in.', 401));
  }
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role || 'user',
    };
    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired session token. Please sign in again.', 401));
  }
}

function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      req.user = {
        id: decoded.sub,
        email: decoded.email,
        name: decoded.name,
        role: decoded.role || 'user',
      };
    } catch (_) {
      // Ignore invalid token on optional routes
    }
  }
  return next();
}

function requireApiKey(req, _res, next) {
  if (!env.adminApiKey) {
    return next();
  }
  const provided = req.headers['x-api-key'] || '';
  const expectedBuf = Buffer.from(env.adminApiKey);
  const providedBuf = Buffer.from(String(provided));

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return next(new AppError('Unauthorized: valid X-API-Key header required', 401));
  }
  return next();
}

module.exports = {
  requireAuth,
  optionalAuth,
  requireApiKey,
};

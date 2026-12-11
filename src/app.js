'use strict';

const path = require('path');
const express = require('express');
const compression = require('compression');
const requestId = require('./middleware/requestId');
const requestLogger = require('./middleware/logger');
const { helmetMiddleware, corsMiddleware, sanitizeRequest } = require('./middleware/security');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const salesRoutes = require('./routes/salesRoutes');
const contactRoutes = require('./routes/contactRoutes');

const app = express();

app.set('trust proxy', 1);

// Core production middleware stack
app.use(requestId);
app.use(requestLogger);
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(sanitizeRequest);

// API routes
app.use('/api/health', healthRoutes);
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/contact', contactRoutes);

// Static redesigned frontend
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir, { maxAge: '1h' }));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  return res.sendFile(path.join(publicDir, 'index.html'));
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

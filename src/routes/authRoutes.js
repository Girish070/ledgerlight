'use strict';

const express = require('express');
const { register, login, getMe, logout } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateRegisterPayload, validateLoginPayload } = require('../middleware/validate');

const router = express.Router();

router.post('/register', authLimiter, validateRegisterPayload, register);
router.post('/login', authLimiter, validateLoginPayload, login);
router.get('/me', requireAuth, getMe);
router.post('/logout', requireAuth, logout);

module.exports = router;

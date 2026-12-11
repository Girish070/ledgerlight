'use strict';

const express = require('express');
const { createContactMessage, listContactMessages } = require('../controllers/contactController');
const { validateContactPayload } = require('../middleware/validate');
const { contactLimiter } = require('../middleware/rateLimiter');
const { requireApiKey } = require('../middleware/auth');

const router = express.Router();

router.post('/', contactLimiter, validateContactPayload, createContactMessage);
router.get('/', requireApiKey, listContactMessages);

module.exports = router;

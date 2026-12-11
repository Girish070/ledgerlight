'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Sale = require('../models/Sale');
const UploadBatch = require('../models/UploadBatch');
const env = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, company } = req.body;

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    company,
    passwordHash,
  });

  const token = signToken(user);

  res.status(201).json({
    message: 'Account created successfully',
    token,
    user: user.toSafeJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user);

  res.json({
    message: 'Signed in successfully',
    token,
    user: user.toSafeJSON(),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User account not found', 404);
  }

  const [salesCount, batchesCount] = await Promise.all([
    Sale.countDocuments({ userId: user._id }),
    UploadBatch.countDocuments({ userId: user._id }),
  ]);

  res.json({
    user: user.toSafeJSON(),
    stats: {
      salesCount,
      batchesCount,
    },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.json({ message: 'Signed out successfully' });
});

module.exports = {
  register,
  login,
  getMe,
  logout,
};

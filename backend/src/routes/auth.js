import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth, getJwtSecret } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizeAndValidateEmail, validateString } from '../utils/validators.js';

const router = Router();

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, getJwtSecret(), {
    expiresIn: '7d',
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const name = validateString(req.body?.name, {
      field: 'Name',
      required: true,
      min: 2,
      max: 80,
    });
    const email = normalizeAndValidateEmail(req.body?.email);
    const password = req.body?.password;

    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters', 400);
    }
    if (password.length > 128) {
      throw new AppError('Password cannot exceed 128 characters', 400);
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
    });

    const token = signToken(user._id);

    res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = normalizeAndValidateEmail(req.body?.email);
    const password = req.body?.password;

    if (typeof password !== 'string' || password.length === 0) {
      throw new AppError('Password is required', 400);
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = signToken(user._id);

    res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: req.user.toSafeJSON(),
  });
});

export default router;

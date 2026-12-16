const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: 'Too many login attempts. Please try again later.' },
});

function cookieOptions(remember) {
  const isProduction = process.env.NODE_ENV === 'production';
  const maxAge = remember ? 7 * 24 * 60 * 60 * 1000 : 8 * 60 * 60 * 1000;
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProduction,
    maxAge,
    path: '/',
  };
}

function signToken(user, remember) {
  const expiresIn = remember ? '7d' : '8h';
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn }
  );
}

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const remember = Boolean(req.body?.remember);

    if (!email || !password) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, role FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.role !== 'superadmin') {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user, remember);
    res.cookie('lw_token', token, cookieOptions(remember));
    return res.json({ email: user.email, role: user.role });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ email: req.user.email, role: req.user.role });
});

router.post('/logout', (req, res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('lw_token', {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProduction,
    path: '/',
  });
  return res.json({ ok: true });
});

module.exports = router;

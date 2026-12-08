const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function setTokenCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

// POST /api/register
async function register(req, res, next) {
  try {
    const { username, fullname, email, password } = req.body;

    if (!username || !fullname || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username)) {
      return res.status(400).json({ success: false, message: 'Username must be 3-30 characters (letters, numbers, underscore, dot only).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one uppercase letter and one number.' });
    }

    if (User.findByUsername(username)) {
      return res.status(409).json({ success: false, message: 'Username is already taken.' });
    }
    if (User.findByEmail(email)) {
      return res.status(409).json({ success: false, message: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = User.create({ username, fullname, email, password: hashedPassword });

    const token = signToken(user);
    setTokenCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: User.toPublicJSON(user),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/login
async function login(req, res, next) {
  try {
    const { identifier, password } = req.body; // identifier = username or email

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Username/email and password are required.' });
    }

    const user = User.findByUsernameOrEmail(identifier);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const token = signToken(user);
    setTokenCookie(res, token);

    res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: User.toPublicJSON(user),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/logout
function logout(req, res) {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully.' });
}

// GET /api/me  (current logged-in user)
function me(req, res) {
  res.json({ success: true, user: User.toPublicJSON(req.user) });
}

module.exports = { register, login, logout, me };

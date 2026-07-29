// Handles account creation, login, logout, and "who am I" checks

const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');

const router = express.Router();
const SALT_ROUNDS = 10; // how much extra work bcrypt does when hashing passwords (higher = slower + more secure)

// POST /api/auth/signup - creates a new account
router.post('/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Basic form validation before touching the database
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are all required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Make sure no one already has this email or username
    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existing) {
      return res.status(409).json({ error: 'An account with that username or email already exists.' });
    }

    // Never store the raw password, only a scrambled (hashed) version of it
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ username, email, passwordHash });

    // Log the new user in right away by saving their id in the session
    req.session.userId = user._id;
    res.status(201).json({ id: user._id, username: user.username, email: user.email });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Something went wrong creating your account.' });
  }
});

// POST /api/auth/login - checks credentials and starts a session
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Compares the typed password against the stored hash (never a plain-text match)
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    req.session.userId = user._id;
    res.json({ id: user._id, username: user.username, email: user.email });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Something went wrong logging you in.' });
  }
});

// POST /api/auth/logout:  ends the session and clears the login cookie
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

// GET /api/auth/me - tells the front end who's currently logged in (if anyone)
router.get('/me', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not signed in' });
  }
  const user = await User.findById(req.session.userId).select('username email');
  if (!user) {
    return res.status(401).json({ error: 'Not signed in' });
  }
  res.json({ id: user._id, username: user.username, email: user.email });
});

module.exports = router;

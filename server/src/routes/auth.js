const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');
const { Person, PersonRecord } = require('../models/People');
const auth = require('../middleware/auth');

const router = express.Router();

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food & Dining', icon: '🍽️', color: '#f97316' },
  { name: 'Transport', icon: '🚗', color: '#3b82f6' },
  { name: 'Housing', icon: '🏠', color: '#8b5cf6' },
  { name: 'Utilities', icon: '💡', color: '#eab308' },
  { name: 'Healthcare', icon: '🏥', color: '#ef4444' },
  { name: 'Entertainment', icon: '🎬', color: '#ec4899' },
  { name: 'Shopping', icon: '🛍️', color: '#06b6d4' },
  { name: 'Education', icon: '📚', color: '#10b981' },
  { name: 'Personal Care', icon: '💆', color: '#a78bfa' },
  { name: 'Travel', icon: '✈️', color: '#14b8a6' },
  { name: 'Other Expense', icon: '💸', color: '#6b7280' },
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', icon: '💼', color: '#22c55e' },
  { name: 'Freelance', icon: '💻', color: '#06b6d4' },
  { name: 'Investments', icon: '📈', color: '#f59e0b' },
  { name: 'Other Income', icon: '💰', color: '#6b7280' },
];

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName, username } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const user = await User.create({
      email,
      username: username || undefined,
      passwordHash: password,
      displayName: displayName || email.split('@')[0],
    });

    const expenseCats = DEFAULT_EXPENSE_CATEGORIES.map((c, i) => ({ ...c, userId: user._id, type: 'expense', sortOrder: i + 1, isDefault: true }));
    const incomeCats = DEFAULT_INCOME_CATEGORIES.map((c, i) => ({ ...c, userId: user._id, type: 'income', sortOrder: i + 1, isDefault: true }));
    await Category.insertMany([...expenseCats, ...incomeCats]);

    const token = signToken(user._id);
    res.status(201).json({ token, user: user.toPublic() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login (supports email or username)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email/username and password are required' });

    const identifier = email.trim().toLowerCase();
    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await user.comparePassword(password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(user._id);
    res.json({ token, user: user.toPublic() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.json({ user: req.user });
});

// PATCH /api/auth/profile
router.patch('/profile', auth, async (req, res) => {
  try {
    const { displayName, username, currency, timezone } = req.body;
    const updates = {};
    if (displayName !== undefined) updates.displayName = displayName;
    if (currency !== undefined) updates.currency = currency;
    if (timezone !== undefined) updates.timezone = timezone;
    if (username !== undefined) {
      const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (clean.length < 3) return res.status(400).json({ error: 'Username must be at least 3 characters (letters, numbers, _)' });
      const taken = await User.findOne({ username: clean, _id: { $ne: req.user._id } });
      if (taken) return res.status(409).json({ error: 'Username is already taken' });
      updates.username = clean;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-passwordHash');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/change-password
router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords are required' });
    if (newPassword.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });

    const user = await User.findById(req.user._id);
    const valid = await user.comparePassword(currentPassword);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

    user.passwordHash = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/export
router.get('/export', auth, async (req, res) => {
  try {
    const [categories, transactions, people, records] = await Promise.all([
      Category.find({ userId: req.user._id }),
      Transaction.find({ userId: req.user._id, deletedAt: null }).populate('categoryId', 'name type'),
      Person.find({ userId: req.user._id }),
      PersonRecord.find({ userId: req.user._id }),
    ]);
    res.json({
      exportedAt: new Date().toISOString(),
      user: req.user,
      categories,
      transactions,
      people,
      records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

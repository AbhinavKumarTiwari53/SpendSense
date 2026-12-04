const express = require('express');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const { type } = req.query;
    const filter = { userId: req.user._id, archivedAt: null };
    if (type) filter.type = type;
    const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/categories
router.post('/', async (req, res) => {
  try {
    const { name, type, icon, color } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Name and type are required' });
    const count = await Category.countDocuments({ userId: req.user._id, type, archivedAt: null });
    const category = await Category.create({
      userId: req.user._id, name, type,
      icon: icon || (type === 'expense' ? '💸' : '💰'),
      color: color || '#6366f1',
      sortOrder: count + 1,
    });
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/categories/:id
router.patch('/:id', async (req, res) => {
  try {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json(category);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/categories/:id  (soft archive)
router.delete('/:id', async (req, res) => {
  try {
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { archivedAt: new Date() },
      { new: true }
    );
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json({ message: 'Category archived' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

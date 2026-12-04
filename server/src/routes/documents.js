const express = require('express');
const FinancialDocument = require('../models/FinancialDocument');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/documents
router.get('/', async (req, res) => {
  try {
    const docs = await FinancialDocument.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/documents
router.post('/', async (req, res) => {
  try {
    const { title, docType, financialYear, status, amountPaise, notes } = req.body;
    if (!title) return res.status(400).json({ error: 'Document title is required' });
    const doc = await FinancialDocument.create({
      userId: req.user._id,
      title,
      docType: docType || 'other',
      financialYear: financialYear || '2025-26',
      status: status || 'pending',
      amountPaise: Math.round(Number(amountPaise) || 0),
      notes,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/documents/:id
router.patch('/:id', async (req, res) => {
  try {
    const doc = await FinancialDocument.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/documents/:id
router.delete('/:id', async (req, res) => {
  try {
    const doc = await FinancialDocument.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json({ message: 'Document removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

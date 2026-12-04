const express = require('express');
const Transaction = require('../models/Transaction');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/transactions
router.get('/', async (req, res) => {
  try {
    const { type, categoryId, necessity, paymentMethod, search, startDate, endDate, page = 1, limit = 100 } = req.query;
    const filter = { userId: req.user._id, deletedAt: null };
    if (type) filter.type = type;
    if (categoryId) filter.categoryId = categoryId;
    if (necessity) filter.necessity = necessity;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (search) {
      filter.$or = [
        { description: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
      ];
    }
    if (startDate || endDate) {
      filter.transactionDate = {};
      if (startDate) filter.transactionDate.$gte = new Date(startDate + 'T00:00:00.000Z');
      if (endDate) filter.transactionDate.$lte = new Date(endDate + 'T23:59:59.999Z');
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('categoryId', 'name icon color type')
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Transaction.countDocuments(filter),
    ]);
    res.json({ transactions, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transactions
router.post('/', async (req, res) => {
  try {
    const { amountPaise, type, categoryId, transactionDate, time, hasTime, paymentMethod, necessity, description, notes } = req.body;
    if (!amountPaise || !type || !categoryId) return res.status(400).json({ error: 'Amount, type, and category are required' });
    const category = await Category.findOne({ _id: categoryId, userId: req.user._id });
    if (!category) return res.status(404).json({ error: 'Category not found' });

    let parsedDate;
    const isExplicitTime = Boolean(time && typeof time === 'string' && /^\d{1,2}:\d{2}/.test(time));
    if (transactionDate) {
      if (isExplicitTime) {
        const datePart = transactionDate.toString().split('T')[0];
        parsedDate = new Date(`${datePart}T${time}:00`);
      } else {
        parsedDate = new Date(transactionDate);
      }
    } else {
      parsedDate = new Date();
    }

    const transaction = await Transaction.create({
      userId: req.user._id,
      amountPaise: Math.round(amountPaise),
      type,
      categoryId,
      paymentMethod: paymentMethod || 'online',
      necessity: necessity || null,
      transactionDate: parsedDate,
      hasTime: hasTime !== undefined ? Boolean(hasTime) : isExplicitTime,
      time: isExplicitTime ? time : (hasTime ? `${String(parsedDate.getHours()).padStart(2, '0')}:${String(parsedDate.getMinutes()).padStart(2, '0')}` : null),
      description,
      notes,
    });
    await transaction.populate('categoryId', 'name icon color type');
    res.status(201).json(transaction);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transactions/bulk
router.post('/bulk', async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No transactions provided' });
    }
    const userCategories = await Category.find({ userId: req.user._id, archivedAt: null });
    const defaultExpense = userCategories.find((c) => c.type === 'expense')?._id;
    const defaultIncome = userCategories.find((c) => c.type === 'income')?._id;

    const docs = items.map((item) => ({
      userId: req.user._id,
      amountPaise: Math.max(1, Math.round(Number(item.amountPaise))),
      type: item.type === 'income' ? 'income' : 'expense',
      categoryId: item.categoryId || (item.type === 'income' ? defaultIncome : defaultExpense),
      paymentMethod: ['cash', 'online', 'upi'].includes(item.paymentMethod) ? item.paymentMethod : 'online',
      necessity: ['essential', 'optional', 'luxury'].includes(item.necessity) ? item.necessity : null,
      transactionDate: item.transactionDate ? new Date(item.transactionDate) : new Date(),
      description: item.description || '',
      notes: item.notes || 'Imported from statement',
      source: 'statement_import',
    }));

    const inserted = await Transaction.insertMany(docs);
    res.status(201).json({ importedCount: inserted.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/transactions/:id
router.patch('/:id', async (req, res) => {
  try {
    const allowed = ['amountPaise', 'type', 'categoryId', 'transactionDate', 'time', 'hasTime', 'paymentMethod', 'necessity', 'description', 'notes'];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    if (updates.amountPaise) updates.amountPaise = Math.round(updates.amountPaise);
    if (updates.time && updates.transactionDate) {
      const datePart = updates.transactionDate.toString().split('T')[0];
      updates.transactionDate = new Date(`${datePart}T${updates.time}:00`);
      updates.hasTime = true;
    }
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, deletedAt: null },
      updates,
      { new: true, runValidators: true }
    ).populate('categoryId', 'name icon color type');
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    res.json(tx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transactions/:id/restore
router.post('/:id/restore', async (req, res) => {
  try {
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { deletedAt: null },
      { new: true }
    ).populate('categoryId', 'name icon color type');
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    res.json(tx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

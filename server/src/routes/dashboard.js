const express = require('express');
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/dashboard/summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get('/summary', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = { userId: req.user._id, deletedAt: null };
    if (startDate || endDate) {
      match.transactionDate = {};
      if (startDate) match.transactionDate.$gte = new Date(startDate + 'T00:00:00.000Z');
      if (endDate) match.transactionDate.$lte = new Date(endDate + 'T23:59:59.999Z');
    }

    const [totals, byCategory, byNecessity, recentTransactions, totalActiveCount] = await Promise.all([
      Transaction.aggregate([
        { $match: match },
        { $group: { _id: '$type', total: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { ...match, type: 'expense' } },
        { $group: { _id: '$categoryId', amountPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
        { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            categoryId: '$_id',
            categoryName: { $ifNull: ['$category.name', 'Uncategorized'] },
            categoryIcon: { $ifNull: ['$category.icon', '📦'] },
            categoryColor: { $ifNull: ['$category.color', '#64748b'] },
            amountPaise: 1,
            count: 1,
          },
        },
        { $sort: { amountPaise: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { ...match, type: 'expense', necessity: { $in: ['essential', 'optional', 'luxury'] } } },
        { $group: { _id: '$necessity', amountPaise: { $sum: '$amountPaise' } } },
      ]),
      Transaction.find(match)
        .populate('categoryId', 'name icon color type')
        .sort({ transactionDate: -1, createdAt: -1 })
        .limit(10),
      Transaction.countDocuments({ userId: req.user._id, deletedAt: null }),
    ]);

    let incomePaise = 0;
    let expensesPaise = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    for (const t of totals) {
      if (t._id === 'income') { incomePaise = t.total; incomeCount = t.count; }
      if (t._id === 'expense') { expensesPaise = t.total; expenseCount = t.count; }
    }

    const spendingComposition = byCategory.map((c) => ({
      ...c,
      sharePercentage: expensesPaise > 0 ? Math.round((c.amountPaise / expensesPaise) * 1000) / 10 : 0,
    }));

    const spendingByNecessity = ['essential', 'optional', 'luxury'].map((tier) => {
      const found = byNecessity.find((n) => n._id === tier);
      const amountPaise = found ? found.amountPaise : 0;
      return {
        necessity: tier,
        label: tier.charAt(0).toUpperCase() + tier.slice(1),
        amountPaise,
        sharePercentage: expensesPaise > 0 ? Math.round((amountPaise / expensesPaise) * 1000) / 10 : 0,
      };
    });

    res.json({
      incomePaise,
      expensesPaise,
      netCashFlowPaise: incomePaise - expensesPaise,
      incomeCount,
      expenseCount,
      spendingComposition,
      spendingByNecessity,
      recentTransactions,
      hasActivityInRange: incomeCount + expenseCount > 0,
      totalActiveTransactionCount: totalActiveCount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

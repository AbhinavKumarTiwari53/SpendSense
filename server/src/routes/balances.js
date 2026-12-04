const express = require('express');
const Transaction = require('../models/Transaction');
const { AccountBalance, BalanceTransfer, BalanceAdjustment } = require('../models/AccountBalance');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

async function computeBalances(userId) {
  const config = await AccountBalance.findOne({ userId });
  const startingCash = config?.startingCashPaise || 0;
  const startingOnline = config?.startingOnlinePaise || 0;
  const configuredAt = config?.configuredAt || null;

  // Only count transactions on or after configuredAt if set, otherwise all active transactions
  const txFilter = { userId, deletedAt: null };
  const [txs, transfers, adjustments] = await Promise.all([
    Transaction.find(txFilter).select('amountPaise type paymentMethod transactionDate'),
    BalanceTransfer.find({ userId }).sort({ transferDate: -1 }).limit(50),
    BalanceAdjustment.find({ userId }).sort({ adjustmentDate: -1 }).limit(50),
  ]);

  let cashDelta = 0;
  let onlineDelta = 0;

  for (const tx of txs) {
    const sign = tx.type === 'income' ? 1 : -1;
    if (tx.paymentMethod === 'cash') cashDelta += sign * tx.amountPaise;
    else onlineDelta += sign * tx.amountPaise; // online or upi
  }

  for (const tr of transfers) {
    if (tr.fromAccount === 'cash' && tr.toAccount === 'online') {
      cashDelta -= tr.amountPaise;
      onlineDelta += tr.amountPaise;
    } else if (tr.fromAccount === 'online' && tr.toAccount === 'cash') {
      onlineDelta -= tr.amountPaise;
      cashDelta += tr.amountPaise;
    }
  }

  for (const adj of adjustments) {
    if (adj.account === 'cash') cashDelta += adj.deltaPaise;
    else onlineDelta += adj.deltaPaise;
  }

  const currentCashPaise = startingCash + cashDelta;
  const currentOnlinePaise = startingOnline + onlineDelta;
  const totalAvailablePaise = currentCashPaise + currentOnlinePaise;

  return {
    balancesConfigured: Boolean(config?.balancesConfigured),
    startingCashPaise: startingCash,
    startingOnlinePaise: startingOnline,
    currentCashPaise,
    currentOnlinePaise,
    totalAvailablePaise,
    configuredAt,
    recentTransfers: transfers.slice(0, 10),
    recentAdjustments: adjustments.slice(0, 10),
  };
}

// GET /api/balances
router.get('/', async (req, res) => {
  try {
    const data = await computeBalances(req.user._id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/balances/starting
router.put('/starting', async (req, res) => {
  try {
    const { startingCashPaise = 0, startingOnlinePaise = 0 } = req.body;
    await AccountBalance.findOneAndUpdate(
      { userId: req.user._id },
      {
        startingCashPaise: Math.round(Number(startingCashPaise)),
        startingOnlinePaise: Math.round(Number(startingOnlinePaise)),
        balancesConfigured: true,
        configuredAt: new Date(),
      },
      { upsert: true, new: true }
    );
    const data = await computeBalances(req.user._id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/balances/transfers
router.post('/transfers', async (req, res) => {
  try {
    const { fromAccount, toAccount, amountPaise, notes } = req.body;
    if (!['cash', 'online'].includes(fromAccount) || !['cash', 'online'].includes(toAccount) || fromAccount === toAccount) {
      return res.status(400).json({ error: 'Invalid transfer accounts' });
    }
    if (!amountPaise || amountPaise < 1) {
      return res.status(400).json({ error: 'Amount must be positive' });
    }
    await BalanceTransfer.create({
      userId: req.user._id,
      fromAccount,
      toAccount,
      amountPaise: Math.round(amountPaise),
      notes,
    });
    const data = await computeBalances(req.user._id);
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/balances/adjustments
router.post('/adjustments', async (req, res) => {
  try {
    const { account, deltaPaise, reason } = req.body;
    if (!['cash', 'online'].includes(account)) {
      return res.status(400).json({ error: 'Invalid account' });
    }
    if (!deltaPaise || Number(deltaPaise) === 0) {
      return res.status(400).json({ error: 'Adjustment amount cannot be zero' });
    }
    await BalanceAdjustment.create({
      userId: req.user._id,
      account,
      deltaPaise: Math.round(Number(deltaPaise)),
      reason: reason || 'Manual balance reconciliation',
    });
    const data = await computeBalances(req.user._id);
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

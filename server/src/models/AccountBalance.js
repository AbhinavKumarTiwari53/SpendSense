const mongoose = require('mongoose');

const accountBalanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  startingCashPaise: { type: Number, default: 0 },
  startingOnlinePaise: { type: Number, default: 0 },
  balancesConfigured: { type: Boolean, default: false },
  configuredAt: { type: Date, default: null },
}, { timestamps: true });

const balanceTransferSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fromAccount: { type: String, enum: ['cash', 'online'], required: true },
  toAccount: { type: String, enum: ['cash', 'online'], required: true },
  amountPaise: { type: Number, required: true, min: 1 },
  transferDate: { type: Date, default: Date.now },
  notes: { type: String, trim: true },
}, { timestamps: true });

const balanceAdjustmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  account: { type: String, enum: ['cash', 'online'], required: true },
  deltaPaise: { type: Number, required: true },
  reason: { type: String, trim: true, required: true },
  adjustmentDate: { type: Date, default: Date.now },
}, { timestamps: true });

const AccountBalance = mongoose.model('AccountBalance', accountBalanceSchema);
const BalanceTransfer = mongoose.model('BalanceTransfer', balanceTransferSchema);
const BalanceAdjustment = mongoose.model('BalanceAdjustment', balanceAdjustmentSchema);

module.exports = { AccountBalance, BalanceTransfer, BalanceAdjustment };

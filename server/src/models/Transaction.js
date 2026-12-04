const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amountPaise: { type: Number, required: true, min: 1 },
  type: { type: String, enum: ['income', 'expense'], required: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  transactionDate: { type: Date, required: true, default: Date.now },
  paymentMethod: { type: String, enum: ['online', 'cash', 'upi'], required: true, default: 'online' },
  necessity: { type: String, enum: ['essential', 'optional', 'luxury', null], default: null },
  hasTime: { type: Boolean, default: false },
  time: { type: String, default: null, trim: true },
  description: { type: String, trim: true },
  notes: { type: String, trim: true },
  source: { type: String, enum: ['manual', 'statement_import'], default: 'manual' },
  reviewStatus: { type: String, enum: ['pending', 'reviewed', 'dismissed'], default: 'pending' },
  reviewNote: { type: String, default: null },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

transactionSchema.index({ userId: 1, transactionDate: -1 });
transactionSchema.index({ userId: 1, type: 1 });
transactionSchema.index({ userId: 1, categoryId: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);

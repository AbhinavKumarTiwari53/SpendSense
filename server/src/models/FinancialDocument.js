const mongoose = require('mongoose');

const financialDocumentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  docType: {
    type: String,
    enum: ['form16', 'ais', '26as', 'bank_statement', 'investment', 'insurance', 'rent_receipt', 'other'],
    default: 'other',
  },
  financialYear: { type: String, default: '2025-26' },
  status: { type: String, enum: ['pending', 'verified', 'filed'], default: 'pending' },
  amountPaise: { type: Number, default: 0 },
  notes: { type: String, trim: true },
}, { timestamps: true });

financialDocumentSchema.index({ userId: 1, financialYear: -1 });

module.exports = mongoose.model('FinancialDocument', financialDocumentSchema);

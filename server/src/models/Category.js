const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  icon: { type: String, default: '📦' },
  color: { type: String, default: '#6366f1' },
  sortOrder: { type: Number, default: 0 },
  isDefault: { type: Boolean, default: false },
  archivedAt: { type: Date, default: null },
}, { timestamps: true });

categorySchema.index({ userId: 1, type: 1, sortOrder: 1 });

module.exports = mongoose.model('Category', categorySchema);

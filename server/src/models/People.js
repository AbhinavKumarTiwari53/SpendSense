const mongoose = require('mongoose');

const personSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  direction: { type: String, enum: ['i_owe_them', 'they_owe_me'], required: true },
  archivedAt: { type: Date, default: null },
}, { timestamps: true });

const personRecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  personId: { type: mongoose.Schema.Types.ObjectId, ref: 'Person', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  amountPaise: { type: Number, required: true, min: 1 },
  direction: { type: String, enum: ['i_owe_them', 'they_owe_me'], required: true },
  recordDate: { type: Date, default: Date.now },
  notes: { type: String, trim: true },
  archivedAt: { type: Date, default: null },
}, { timestamps: true });

const settlementSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recordId: { type: mongoose.Schema.Types.ObjectId, ref: 'PersonRecord', required: true },
  amountPaise: { type: Number, required: true, min: 1 },
  settlementDate: { type: Date, default: Date.now },
  notes: { type: String, trim: true },
}, { timestamps: true });

const Person = mongoose.model('Person', personSchema);
const PersonRecord = mongoose.model('PersonRecord', personRecordSchema);
const Settlement = mongoose.model('Settlement', settlementSchema);

module.exports = { Person, PersonRecord, Settlement };

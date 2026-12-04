const express = require('express');
const { Person, PersonRecord, Settlement } = require('../models/People');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/people
router.get('/', async (req, res) => {
  try {
    const people = await Person.find({ userId: req.user._id, archivedAt: null }).sort({ name: 1 });
    const peopleWithBalance = await Promise.all(people.map(async (p) => {
      const records = await PersonRecord.find({ personId: p._id, archivedAt: null });
      const recordIds = records.map(r => r._id);
      const settlements = await Settlement.find({ recordId: { $in: recordIds } });
      const balancePaise = records.reduce((sum, r) => {
        const settled = settlements
          .filter(s => String(s.recordId) === String(r._id))
          .reduce((a, s) => a + s.amountPaise, 0);
        const remaining = r.amountPaise - settled;
        return sum + (r.direction === 'they_owe_me' ? remaining : -remaining);
      }, 0);
      return { ...p.toObject(), balancePaise };
    }));
    res.json(peopleWithBalance);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/people
router.post('/', async (req, res) => {
  try {
    const { name, direction } = req.body;
    if (!name || !direction) return res.status(400).json({ error: 'Name and direction are required' });
    const person = await Person.create({ userId: req.user._id, name, direction });
    res.status(201).json(person);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/people/:id/records
router.get('/:id/records', async (req, res) => {
  try {
    const records = await PersonRecord.find({ personId: req.params.id, userId: req.user._id, archivedAt: null }).sort({ recordDate: -1 });
    const settlements = await Settlement.find({ recordId: { $in: records.map(r => r._id) } });
    const enriched = records.map(r => {
      const settled = settlements.filter(s => String(s.recordId) === String(r._id)).reduce((a, s) => a + s.amountPaise, 0);
      return { ...r.toObject(), settledPaise: settled, remainingPaise: r.amountPaise - settled };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/people/:id/records
router.post('/:id/records', async (req, res) => {
  try {
    const { name, amountPaise, direction, recordDate, notes } = req.body;
    if (!name || !amountPaise || !direction) return res.status(400).json({ error: 'Name, amount, direction required' });
    const record = await PersonRecord.create({
      userId: req.user._id, personId: req.params.id,
      name, amountPaise: Math.round(amountPaise), direction,
      recordDate: recordDate ? new Date(recordDate) : new Date(), notes,
    });
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/people/records/:recordId/settle
router.post('/records/:recordId/settle', async (req, res) => {
  try {
    const { amountPaise, notes } = req.body;
    if (!amountPaise) return res.status(400).json({ error: 'Amount required' });
    const record = await PersonRecord.findOne({ _id: req.params.recordId, userId: req.user._id });
    if (!record) return res.status(404).json({ error: 'Record not found' });
    const settlement = await Settlement.create({
      userId: req.user._id, recordId: record._id,
      amountPaise: Math.round(amountPaise), notes,
    });
    res.status(201).json(settlement);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

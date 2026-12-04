export function formatPaiseToINR(paise = 0) {
  const abs = Math.abs(Number(paise) || 0) / 100;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `₹${formatted}`;
}

export function formatSignedPaiseToINR(paise = 0) {
  const n = Number(paise) || 0;
  const sign = n < 0 ? '-' : '';
  return `${sign}${formatPaiseToINR(n)}`;
}

export function formatDateHuman(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function toInputDate(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function resolveDateRangePreset(preset) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (preset) {
    case 'this_month': {
      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0);
      return { startDate: toInputDate(start), endDate: toInputDate(end) };
    }
    case 'last_month': {
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      return { startDate: toInputDate(start), endDate: toInputDate(end) };
    }
    case 'last_30_days': {
      const start = new Date(now);
      start.setDate(now.getDate() - 29);
      return { startDate: toInputDate(start), endDate: toInputDate(now) };
    }
    case 'last_3_months': {
      const start = new Date(y, m - 2, 1);
      const end = new Date(y, m + 1, 0);
      return { startDate: toInputDate(start), endDate: toInputDate(end) };
    }
    case 'last_6_months': {
      const start = new Date(y, m - 5, 1);
      const end = new Date(y, m + 1, 0);
      return { startDate: toInputDate(start), endDate: toInputDate(end) };
    }
    case 'this_year': {
      return { startDate: `${y}-01-01`, endDate: `${y}-12-31` };
    }
    case 'lifetime':
    default:
      return { startDate: '', endDate: '' };
  }
}

export function parseCsvStatement(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (row) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const descIdx = headers.findIndex((h) => h.includes('desc') || h.includes('narration') || h.includes('particular') || h.includes('remark'));
  const amtIdx = headers.findIndex((h) => h === 'amount' || h.includes('amount'));
  const debitIdx = headers.findIndex((h) => h.includes('debit') || h.includes('withdraw'));
  const creditIdx = headers.findIndex((h) => h.includes('credit') || h.includes('deposit'));
  const typeIdx = headers.findIndex((h) => h === 'type');

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    if (cols.length < 2) continue;

    let amount = 0;
    let type = 'expense';

    if (debitIdx !== -1 || creditIdx !== -1) {
      const deb = parseFloat((cols[debitIdx] || '').replace(/[^0-9.-]/g, '')) || 0;
      const cred = parseFloat((cols[creditIdx] || '').replace(/[^0-9.-]/g, '')) || 0;
      if (cred > 0) {
        amount = cred;
        type = 'income';
      } else if (deb > 0) {
        amount = deb;
        type = 'expense';
      }
    } else if (amtIdx !== -1) {
      const raw = parseFloat((cols[amtIdx] || '').replace(/[^0-9.-]/g, '')) || 0;
      amount = Math.abs(raw);
      if (typeIdx !== -1) {
        const t = (cols[typeIdx] || '').toLowerCase();
        type = t.includes('cr') || t.includes('inc') ? 'income' : 'expense';
      } else {
        type = raw < 0 ? 'expense' : 'expense';
      }
    }

    if (amount <= 0) continue;

    const rawDate = dateIdx !== -1 ? cols[dateIdx] : '';
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const transactionDate = Number.isNaN(parsedDate.getTime()) ? toInputDate(new Date()) : toInputDate(parsedDate);
    const description = descIdx !== -1 ? cols[descIdx] : `Imported row #${i}`;
    const isUpi = /upi|gpay|phonepe|paytm|bhim/i.test(description);

    rows.push({
      id: `row_${i}`,
      selected: true,
      transactionDate,
      description,
      amountPaise: Math.round(amount * 100),
      type,
      paymentMethod: isUpi ? 'upi' : 'online',
      necessity: 'essential',
    });
  }
  return rows;
}

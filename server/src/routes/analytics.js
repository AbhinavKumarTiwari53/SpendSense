const express = require('express');
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// Helper: Parse date range with timezone
function parseDateRange(query) {
  const { startDate, endDate, timezone = 'Asia/Kolkata' } = query;
  const match = { deletedAt: null, type: 'expense' };

  let start = null;
  let end = null;

  if (startDate) {
    start = new Date(`${startDate}T00:00:00.000Z`);
  }
  if (endDate) {
    end = new Date(`${endDate}T23:59:59.999Z`);
  }

  if (start || end) {
    match.transactionDate = {};
    if (start) match.transactionDate.$gte = start;
    if (end) match.transactionDate.$lte = end;
  }

  return { match, start, end, timezone };
}

// Helper: Calculate exact calendar weekdays and weekend days in a date range
function getCalendarDayCounts(startDate, endDate) {
  if (!startDate || !endDate) return { weekdays: 0, weekendDays: 0, totalDays: 0, byDay: [0, 0, 0, 0, 0, 0, 0] };

  const start = new Date(startDate);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setUTCHours(0, 0, 0, 0);

  let weekdays = 0;
  let weekendDays = 0;
  // byDay index: 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
  const byDay = [0, 0, 0, 0, 0, 0, 0];

  const current = new Date(start);
  while (current <= end) {
    const day = current.getUTCDay();
    byDay[day]++;
    if (day === 0 || day === 6) {
      weekendDays++;
    } else {
      weekdays++;
    }
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return {
    weekdays,
    weekendDays,
    totalDays: weekdays + weekendDays,
    byDay,
  };
}

// Helper: Extract transaction time details and check if reliable
function getReliableTimestampInfo(tx, timezone) {
  if (tx.hasTime === true && tx.time) {
    const parts = tx.time.split(':');
    const hour = parseInt(parts[0], 10);
    const minute = parseInt(parts[1] || '0', 10);
    if (!isNaN(hour)) {
      return { hasTime: true, hour, minute };
    }
  }

  const date = new Date(tx.transactionDate);
  // Check if date has non-zero UTC hours/minutes/seconds
  const utcHours = date.getUTCHours();
  const utcMinutes = date.getUTCMinutes();
  const utcSeconds = date.getUTCSeconds();
  const isExactMidnight = utcHours === 0 && utcMinutes === 0 && utcSeconds === 0;

  if (isExactMidnight && !tx.hasTime) {
    return { hasTime: false, hour: null, minute: null };
  }

  try {
    // Format hour in user's timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hourCycle: 'h23',
      minute: 'numeric',
      timeZone: timezone || 'Asia/Kolkata',
    });
    const parts = formatter.formatToParts(date);
    const hourPart = parts.find((p) => p.type === 'hour')?.value;
    const minutePart = parts.find((p) => p.type === 'minute')?.value;
    const hour = parseInt(hourPart, 10);
    const minute = parseInt(minutePart || '0', 10);
    return { hasTime: true, hour, minute };
  } catch (e) {
    return { hasTime: true, hour: date.getHours(), minute: date.getMinutes() };
  }
}

// -----------------------------------------------------------------------------
// 1. Feature A: Weekday vs Weekend Spending Analysis
// GET /api/analytics/spending-behaviour/weekday-weekend
// -----------------------------------------------------------------------------
router.get('/spending-behaviour/weekday-weekend', async (req, res) => {
  try {
    const { match, start, end, timezone } = parseDateRange(req.query);
    const userMatch = { ...match, userId: req.user._id };

    // Find date bounds if not explicitly supplied
    let effectiveStart = start;
    let effectiveEnd = end;

    if (!effectiveStart || !effectiveEnd) {
      const bounds = await Transaction.aggregate([
        { $match: { userId: req.user._id, deletedAt: null, type: 'expense' } },
        {
          $group: {
            _id: null,
            minDate: { $min: '$transactionDate' },
            maxDate: { $max: '$transactionDate' },
          },
        },
      ]);
      if (bounds.length > 0) {
        if (!effectiveStart) effectiveStart = bounds[0].minDate;
        if (!effectiveEnd) effectiveEnd = bounds[0].maxDate;
      } else {
        effectiveStart = new Date();
        effectiveEnd = new Date();
      }
    }

    const calendarCounts = getCalendarDayCounts(effectiveStart, effectiveEnd);

    // MongoDB aggregation: group by day of week (1 = Sun, 7 = Sat)
    const dayStats = await Transaction.aggregate([
      { $match: userMatch },
      {
        $project: {
          amountPaise: 1,
          dayOfWeek: { $dayOfWeek: { date: '$transactionDate', timezone } },
        },
      },
      {
        $group: {
          _id: '$dayOfWeek',
          totalAmountPaise: { $sum: '$amountPaise' },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    // Map dayStats: 1 = Sun, 2 = Mon, 3 = Tue, 4 = Wed, 5 = Thu, 6 = Fri, 7 = Sat
    const dayMap = {};
    for (const d of dayStats) {
      dayMap[d._id] = d;
    }

    const dayMeta = [
      { mongoDay: 2, name: 'Monday', short: 'Mon', isWeekend: false, calendarIdx: 1 },
      { mongoDay: 3, name: 'Tuesday', short: 'Tue', isWeekend: false, calendarIdx: 2 },
      { mongoDay: 4, name: 'Wednesday', short: 'Wed', isWeekend: false, calendarIdx: 3 },
      { mongoDay: 5, name: 'Thursday', short: 'Thu', isWeekend: false, calendarIdx: 4 },
      { mongoDay: 6, name: 'Friday', short: 'Fri', isWeekend: false, calendarIdx: 5 },
      { mongoDay: 7, name: 'Saturday', short: 'Sat', isWeekend: true, calendarIdx: 6 },
      { mongoDay: 1, name: 'Sunday', short: 'Sun', isWeekend: true, calendarIdx: 0 },
    ];

    let totalWeekdayPaise = 0;
    let totalWeekendPaise = 0;
    let weekdayTransactionCount = 0;
    let weekendTransactionCount = 0;

    const byDayOfWeek = dayMeta.map((d) => {
      const stat = dayMap[d.mongoDay] || { totalAmountPaise: 0, transactionCount: 0 };
      const calendarCount = calendarCounts.byDay[d.calendarIdx] || 0;
      const dailyAveragePaise = calendarCount > 0 ? Math.round(stat.totalAmountPaise / calendarCount) : 0;
      const atvPaise = stat.transactionCount > 0 ? Math.round(stat.totalAmountPaise / stat.transactionCount) : 0;

      if (d.isWeekend) {
        totalWeekendPaise += stat.totalAmountPaise;
        weekendTransactionCount += stat.transactionCount;
      } else {
        totalWeekdayPaise += stat.totalAmountPaise;
        weekdayTransactionCount += stat.transactionCount;
      }

      return {
        day: d.name,
        shortDay: d.short,
        mongoDayIndex: d.mongoDay,
        isWeekend: d.isWeekend,
        totalAmountPaise: stat.totalAmountPaise,
        transactionCount: stat.transactionCount,
        calendarDaysCount: calendarCount,
        dailyAveragePaise,
        averageTransactionValuePaise: atvPaise,
      };
    });

    const totalExpenditurePaise = totalWeekdayPaise + totalWeekendPaise;
    const totalTransactionCount = weekdayTransactionCount + weekendTransactionCount;

    // Use CALENDAR DAYS in date range for daily averages
    const numWeekdays = Math.max(1, calendarCounts.weekdays);
    const numWeekendDays = Math.max(1, calendarCounts.weekendDays);

    const weekdayDailyAveragePaise = Math.round(totalWeekdayPaise / numWeekdays);
    const weekendDailyAveragePaise = Math.round(totalWeekendPaise / numWeekendDays);

    // Average Transaction Values
    const weekdayAtvPaise = weekdayTransactionCount > 0 ? Math.round(totalWeekdayPaise / weekdayTransactionCount) : 0;
    const weekendAtvPaise = weekendTransactionCount > 0 ? Math.round(totalWeekendPaise / weekendTransactionCount) : 0;

    // Comparisons
    let differencePercentage = 0;
    let ratio = 1;
    let higherDayType = 'equal';

    if (weekdayDailyAveragePaise > 0) {
      differencePercentage = Math.round(((weekendDailyAveragePaise - weekdayDailyAveragePaise) / weekdayDailyAveragePaise) * 1000) / 10;
      ratio = Math.round((weekendDailyAveragePaise / weekdayDailyAveragePaise) * 100) / 100;
    }

    if (weekendDailyAveragePaise > weekdayDailyAveragePaise) {
      higherDayType = 'weekend';
    } else if (weekdayDailyAveragePaise > weekendDailyAveragePaise) {
      higherDayType = 'weekday';
    }

    const weekendSharePercentage = totalExpenditurePaise > 0
      ? Math.round((totalWeekendPaise / totalExpenditurePaise) * 1000) / 10
      : 0;

    // Generate analytical insight
    let insight = 'Insufficient expense data in selected period.';
    if (totalExpenditurePaise > 0) {
      if (higherDayType === 'weekend') {
        insight = `Weekend spending is approximately ${ratio}× weekday spending. On average, you spend ₹${(weekendDailyAveragePaise / 100).toFixed(2)} per weekend day compared to ₹${(weekdayDailyAveragePaise / 100).toFixed(2)} per weekday, accounting for ${weekendSharePercentage}% of total expenses.`;
      } else if (higherDayType === 'weekday') {
        const invRatio = Math.round((weekdayDailyAveragePaise / (weekendDailyAveragePaise || 1)) * 100) / 100;
        insight = `Weekday daily spending is ${invRatio}× your weekend spending (₹${(weekdayDailyAveragePaise / 100).toFixed(2)} vs ₹${(weekendDailyAveragePaise / 100).toFixed(2)} per day). Weekdays make up ${100 - weekendSharePercentage}% of your total expenditure.`;
      } else {
        insight = `Your weekday and weekend daily spending are nearly balanced at ₹${(weekdayDailyAveragePaise / 100).toFixed(2)} per day.`;
      }
    }

    res.json({
      summary: {
        totalExpenditurePaise,
        totalTransactionCount,
        totalCalendarDays: calendarCounts.totalDays,
      },
      weekdays: {
        totalExpenditurePaise: totalWeekdayPaise,
        transactionCount: weekdayTransactionCount,
        calendarDaysCount: calendarCounts.weekdays,
        dailyAveragePaise: weekdayDailyAveragePaise,
        averageTransactionValuePaise: weekdayAtvPaise,
        sharePercentage: totalExpenditurePaise > 0 ? Math.round((totalWeekdayPaise / totalExpenditurePaise) * 1000) / 10 : 0,
      },
      weekends: {
        totalExpenditurePaise: totalWeekendPaise,
        transactionCount: weekendTransactionCount,
        calendarDaysCount: calendarCounts.weekendDays,
        dailyAveragePaise: weekendDailyAveragePaise,
        averageTransactionValuePaise: weekendAtvPaise,
        sharePercentage: weekendSharePercentage,
      },
      comparison: {
        higherDayType,
        ratio,
        differencePercentage,
      },
      byDayOfWeek,
      insight,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 2. Feature B: Daily Spending Pattern and Calendar Heatmap
// GET /api/analytics/spending-behaviour/daily-pattern
// -----------------------------------------------------------------------------
router.get('/spending-behaviour/daily-pattern', async (req, res) => {
  try {
    const { year: reqYear, month: reqMonth, timezone = 'Asia/Kolkata' } = req.query;

    const now = new Date();
    const year = reqYear ? parseInt(reqYear, 10) : now.getFullYear();
    const month = reqMonth ? parseInt(reqMonth, 10) : (now.getMonth() + 1); // 1-based month (1 = Jan, 12 = Dec)

    // Month boundary dates in UTC
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const startDateStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDateStr = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

    const start = new Date(`${startDateStr}T00:00:00.000Z`);
    const end = new Date(`${endDateStr}T23:59:59.999Z`);

    const userMatch = {
      userId: req.user._id,
      deletedAt: null,
      type: 'expense',
      transactionDate: { $gte: start, $lte: end },
    };

    // Aggregate by localized YYYY-MM-DD
    const dailyExpenses = await Transaction.aggregate([
      { $match: userMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$transactionDate', timezone } },
          totalAmountPaise: { $sum: '$amountPaise' },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    const dailyMap = {};
    for (const d of dailyExpenses) {
      dailyMap[d._id] = d;
    }

    let monthTotalPaise = 0;
    let maxDailyPaise = 0;
    let highestSpendingDay = null;
    let lowestSpendingDay = null;
    let zeroSpendingDaysCount = 0;
    let activeSpendingDaysCount = 0;

    const days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const cellDate = new Date(`${dateStr}T12:00:00.000Z`);
      const dayOfWeekIdx = cellDate.getUTCDay();
      const dayOfWeek = dayNames[dayOfWeekIdx];

      const stat = dailyMap[dateStr] || { totalAmountPaise: 0, transactionCount: 0 };
      monthTotalPaise += stat.totalAmountPaise;

      if (stat.totalAmountPaise > maxDailyPaise) {
        maxDailyPaise = stat.totalAmountPaise;
      }

      if (stat.totalAmountPaise > 0) {
        activeSpendingDaysCount++;
        if (!highestSpendingDay || stat.totalAmountPaise > highestSpendingDay.amountPaise) {
          highestSpendingDay = {
            date: dateStr,
            dayOfMonth: dayNum,
            dayOfWeek,
            amountPaise: stat.totalAmountPaise,
            transactionCount: stat.transactionCount,
          };
        }
        if (!lowestSpendingDay || stat.totalAmountPaise < lowestSpendingDay.amountPaise) {
          lowestSpendingDay = {
            date: dateStr,
            dayOfMonth: dayNum,
            dayOfWeek,
            amountPaise: stat.totalAmountPaise,
            transactionCount: stat.transactionCount,
          };
        }
      } else {
        zeroSpendingDaysCount++;
      }

      days.push({
        date: dateStr,
        dayOfMonth: dayNum,
        dayOfWeek,
        dayOfWeekIndex: dayOfWeekIdx,
        isWeekend: dayOfWeekIdx === 0 || dayOfWeekIdx === 6,
        amountPaise: stat.totalAmountPaise,
        transactionCount: stat.transactionCount,
      });
    }

    // Assign intensity shade level (0 to 4)
    const daysWithShades = days.map((d) => {
      let level = 0;
      if (d.amountPaise > 0 && maxDailyPaise > 0) {
        const ratio = d.amountPaise / maxDailyPaise;
        if (ratio > 0.75) level = 4;
        else if (ratio > 0.5) level = 3;
        else if (ratio > 0.25) level = 2;
        else level = 1;
      }
      return { ...d, intensityLevel: level };
    });

    const monthDailyAveragePaise = Math.round(monthTotalPaise / daysInMonth);

    // Navigation info
    const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
    const nextMonthDate = new Date(Date.UTC(year, month, 1));

    // Get available transaction years for user
    const yearStats = await Transaction.aggregate([
      { $match: { userId: req.user._id, deletedAt: null } },
      { $group: { _id: { $year: { date: '$transactionDate', timezone } } } },
      { $sort: { _id: -1 } },
    ]);
    const availableYears = yearStats.map((y) => y._id).filter(Boolean);
    if (!availableYears.includes(year)) availableYears.push(year);
    availableYears.sort((a, b) => b - a);

    // Formulate insight
    let insight = `No spending recorded for ${new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}.`;
    if (monthTotalPaise > 0) {
      const highestFormatted = highestSpendingDay ? `₹${(highestSpendingDay.amountPaise / 100).toFixed(2)} on ${highestSpendingDay.dayOfMonth} ${new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-IN', { month: 'short' })}` : '';
      insight = `Total month expenditure is ₹${(monthTotalPaise / 100).toFixed(2)} across ${activeSpendingDaysCount} active days (avg ₹${(monthDailyAveragePaise / 100).toFixed(2)}/day). Highest spend was ${highestFormatted}. You had ${zeroSpendingDaysCount} zero-expense days.`;
    }

    res.json({
      selectedMonth: {
        year,
        month,
        monthName: new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-IN', { month: 'long' }),
        daysInMonth,
        startDate: startDateStr,
        endDate: endDateStr,
      },
      stats: {
        monthTotalPaise,
        monthDailyAveragePaise,
        maxDailyPaise,
        activeSpendingDaysCount,
        zeroSpendingDaysCount,
        highestSpendingDay,
        lowestSpendingDay,
      },
      calendarGrid: {
        firstDayOfWeekIndex: days[0]?.dayOfWeekIndex || 0, // 0 = Sun
        days: daysWithShades,
      },
      navigation: {
        prev: { year: prevMonthDate.getUTCFullYear(), month: prevMonthDate.getUTCMonth() + 1 },
        next: { year: nextMonthDate.getUTCFullYear(), month: nextMonthDate.getUTCMonth() + 1 },
        availableYears,
      },
      insight,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 3. Feature C: Spending by Time Period
// GET /api/analytics/spending-behaviour/time-period
// -----------------------------------------------------------------------------
router.get('/spending-behaviour/time-period', async (req, res) => {
  try {
    const { match, timezone } = parseDateRange(req.query);
    const userMatch = { ...match, userId: req.user._id };

    // Fetch expense transactions in range
    const transactions = await Transaction.find(userMatch).select('amountPaise transactionDate hasTime time description');

    const periods = {
      morning: {
        id: 'morning',
        label: 'Morning',
        timeRange: '5:00 AM – 11:59 AM',
        icon: '🌅',
        amountPaise: 0,
        transactionCount: 0,
      },
      afternoon: {
        id: 'afternoon',
        label: 'Afternoon',
        timeRange: '12:00 PM – 4:59 PM',
        icon: '☀️',
        amountPaise: 0,
        transactionCount: 0,
      },
      evening: {
        id: 'evening',
        label: 'Evening',
        timeRange: '5:00 PM – 8:59 PM',
        icon: '🌆',
        amountPaise: 0,
        transactionCount: 0,
      },
      night: {
        id: 'night',
        label: 'Night',
        timeRange: '9:00 PM – 4:59 AM',
        icon: '🌙',
        amountPaise: 0,
        transactionCount: 0,
      },
    };

    let classifiedCount = 0;
    let classifiedAmountPaise = 0;
    let unclassifiedCount = 0;
    let unclassifiedAmountPaise = 0;
    const totalExpenseCount = transactions.length;
    let totalExpenseAmountPaise = 0;

    for (const tx of transactions) {
      totalExpenseAmountPaise += tx.amountPaise;
      const timeInfo = getReliableTimestampInfo(tx, timezone);

      if (timeInfo.hasTime && timeInfo.hour !== null) {
        classifiedCount++;
        classifiedAmountPaise += tx.amountPaise;

        const h = timeInfo.hour;
        let periodKey = 'night';
        if (h >= 5 && h < 12) {
          periodKey = 'morning';
        } else if (h >= 12 && h < 17) {
          periodKey = 'afternoon';
        } else if (h >= 17 && h < 21) {
          periodKey = 'evening';
        } else {
          periodKey = 'night';
        }

        periods[periodKey].amountPaise += tx.amountPaise;
        periods[periodKey].transactionCount += 1;
      } else {
        // Date-only transaction with no reliable hour
        unclassifiedCount++;
        unclassifiedAmountPaise += tx.amountPaise;
      }
    }

    // Process periods
    let highestPeriod = null;
    const periodList = Object.values(periods).map((p) => {
      const atvPaise = p.transactionCount > 0 ? Math.round(p.amountPaise / p.transactionCount) : 0;
      const sharePercentage = classifiedAmountPaise > 0
        ? Math.round((p.amountPaise / classifiedAmountPaise) * 1000) / 10
        : 0;

      const enriched = {
        ...p,
        averageTransactionValuePaise: atvPaise,
        sharePercentage,
      };

      if (!highestPeriod || enriched.amountPaise > highestPeriod.amountPaise) {
        highestPeriod = enriched;
      }

      return enriched;
    });

    const timestampCoveragePercentage = totalExpenseCount > 0
      ? Math.round((classifiedCount / totalExpenseCount) * 1000) / 10
      : 0;

    // Insight generation
    let insight = '';
    if (classifiedCount === 0) {
      insight = `All ${totalExpenseCount} transactions in this range were recorded without exact timestamps (date-only). To preserve analytical honesty, SpendSense does not assign them to arbitrary hours. You can add exact times when logging new transactions.`;
    } else if (highestPeriod && highestPeriod.amountPaise > 0) {
      insight = `${highestPeriod.label} (${highestPeriod.timeRange}) is your peak spending window, representing ${highestPeriod.sharePercentage}% (₹${(highestPeriod.amountPaise / 100).toFixed(2)}) of classified expenses with an average transaction of ₹${(highestPeriod.averageTransactionValuePaise / 100).toFixed(2)}.`;
      if (unclassifiedCount > 0) {
        insight += ` (${unclassifiedCount} date-only transactions without exact time are safely kept unclassified).`;
      }
    } else {
      insight = 'No classified expenses found for the selected date range.';
    }

    res.json({
      periods: periodList,
      highestPeriod: highestPeriod && highestPeriod.amountPaise > 0 ? highestPeriod : null,
      coverage: {
        hasReliableTimestamps: classifiedCount > 0,
        classifiedCount,
        classifiedAmountPaise,
        unclassifiedCount,
        unclassifiedAmountPaise,
        totalExpenseCount,
        totalExpenseAmountPaise,
        timestampCoveragePercentage,
      },
      insight,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 4. Feature D: Average Transaction Value
// GET /api/analytics/spending-behaviour/average-transaction
// -----------------------------------------------------------------------------
router.get('/spending-behaviour/average-transaction', async (req, res) => {
  try {
    const { match, start, end, timezone } = parseDateRange(req.query);
    const userMatch = { ...match, userId: req.user._id };

    // 1. Overall ATV in selected range
    const [overallSummary, byCategoryAgg, anomalyTxs] = await Promise.all([
      Transaction.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: null,
            totalExpenditurePaise: { $sum: '$amountPaise' },
            transactionCount: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: '$categoryId',
            totalAmountPaise: { $sum: '$amountPaise' },
            count: { $sum: 1 },
          },
        },
        { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            categoryId: '$_id',
            categoryName: { $ifNull: ['$category.name', 'Uncategorized'] },
            categoryIcon: { $ifNull: ['$category.icon', '📦'] },
            categoryColor: { $ifNull: ['$category.color', '#64748b'] },
            totalAmountPaise: 1,
            count: 1,
          },
        },
        { $sort: { totalAmountPaise: -1 } },
      ]),
      // Find top high-value transactions
      Transaction.find(userMatch)
        .populate('categoryId', 'name icon color')
        .sort({ amountPaise: -1 })
        .limit(5),
    ]);

    const totalExpenditurePaise = overallSummary[0]?.totalExpenditurePaise || 0;
    const transactionCount = overallSummary[0]?.transactionCount || 0;
    const overallAtvPaise = transactionCount > 0 ? Math.round(totalExpenditurePaise / transactionCount) : 0;

    // 2. ATV by category
    const byCategory = byCategoryAgg.map((c) => {
      const atvPaise = c.count > 0 ? Math.round(c.totalAmountPaise / c.count) : 0;
      const sharePercentage = totalExpenditurePaise > 0
        ? Math.round((c.totalAmountPaise / totalExpenditurePaise) * 1000) / 10
        : 0;
      const isUnusuallyHigh = overallAtvPaise > 0 && atvPaise >= 1.5 * overallAtvPaise;

      return {
        ...c,
        atvPaise,
        sharePercentage,
        isUnusuallyHigh,
      };
    });

    // 3. Comparison with previous period
    let previousPeriod = null;
    let atvChangePercentage = 0;
    let atvTrend = 'stable';

    if (start && end) {
      const durationMs = end.getTime() - start.getTime();
      const prevEnd = new Date(start.getTime() - 1);
      const prevStart = new Date(prevEnd.getTime() - durationMs);

      const prevSummary = await Transaction.aggregate([
        {
          $match: {
            userId: req.user._id,
            deletedAt: null,
            type: 'expense',
            transactionDate: { $gte: prevStart, $lte: prevEnd },
          },
        },
        {
          $group: {
            _id: null,
            totalExpenditurePaise: { $sum: '$amountPaise' },
            transactionCount: { $sum: 1 },
          },
        },
      ]);

      const prevTotalPaise = prevSummary[0]?.totalExpenditurePaise || 0;
      const prevCount = prevSummary[0]?.transactionCount || 0;
      const prevAtvPaise = prevCount > 0 ? Math.round(prevTotalPaise / prevCount) : 0;

      if (prevAtvPaise > 0 && overallAtvPaise > 0) {
        atvChangePercentage = Math.round(((overallAtvPaise - prevAtvPaise) / prevAtvPaise) * 1000) / 10;
        if (atvChangePercentage > 1) atvTrend = 'up';
        else if (atvChangePercentage < -1) atvTrend = 'down';
        else atvTrend = 'stable';
      }

      previousPeriod = {
        startDate: prevStart.toISOString().split('T')[0],
        endDate: prevEnd.toISOString().split('T')[0],
        totalExpenditurePaise: prevTotalPaise,
        transactionCount: prevCount,
        atvPaise: prevAtvPaise,
      };
    }

    // 4. Monthly ATV Trend (past 6-12 months or in range)
    const monthlyTrendAgg = await Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          deletedAt: null,
          type: 'expense',
          ...(start ? { transactionDate: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 11)) } } : {}),
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$transactionDate', timezone } },
          totalAmountPaise: { $sum: '$amountPaise' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const monthlyTrend = monthlyTrendAgg.map((m) => {
      const atvPaise = m.count > 0 ? Math.round(m.totalAmountPaise / m.count) : 0;
      const [y, mon] = m._id.split('-');
      const dateObj = new Date(Date.UTC(parseInt(y, 10), parseInt(mon, 10) - 1, 1));
      const monthLabel = dateObj.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

      return {
        monthKey: m._id,
        monthLabel,
        totalAmountPaise: m.totalAmountPaise,
        transactionCount: m.count,
        atvPaise,
      };
    });

    // 5. Unusually high transaction anomalies
    const anomalies = anomalyTxs
      .filter((t) => overallAtvPaise > 0 && t.amountPaise >= 2.0 * overallAtvPaise)
      .map((t) => ({
        id: t._id,
        description: t.description || 'Expense',
        categoryName: t.categoryId?.name || 'General',
        categoryIcon: t.categoryId?.icon || '📦',
        amountPaise: t.amountPaise,
        transactionDate: t.transactionDate,
        factorOfAtv: Math.round((t.amountPaise / overallAtvPaise) * 10) / 10,
      }));

    // Generate analytical insight
    let insight = 'No expense data available to compute Average Transaction Value.';
    if (transactionCount > 0) {
      const topCategory = byCategory[0];
      const highestAtvCat = [...byCategory].sort((a, b) => b.atvPaise - a.atvPaise)[0];

      let trendMsg = '';
      if (previousPeriod && previousPeriod.atvPaise > 0) {
        const direction = atvChangePercentage > 0 ? 'increased' : 'decreased';
        trendMsg = ` Your average transaction value ${direction} by ${Math.abs(atvChangePercentage)}% compared to the previous period (₹${(previousPeriod.atvPaise / 100).toFixed(2)}).`;
      }

      insight = `Your overall Average Transaction Value is ₹${(overallAtvPaise / 100).toFixed(2)} across ${transactionCount} expenses totaling ₹${(totalExpenditurePaise / 100).toFixed(2)}.${trendMsg}`;
      if (highestAtvCat && highestAtvCat.atvPaise > overallAtvPaise) {
        insight += ` ${highestAtvCat.categoryName} had the highest ATV at ₹${(highestAtvCat.atvPaise / 100).toFixed(2)} per expense (${Math.round((highestAtvCat.atvPaise / overallAtvPaise) * 10) / 10}× average).`;
      }
    }

    res.json({
      overall: {
        totalExpenditurePaise,
        transactionCount,
        atvPaise: overallAtvPaise,
      },
      comparison: {
        previousPeriod,
        atvChangePercentage,
        atvTrend,
      },
      byCategory,
      monthlyTrend,
      anomalies,
      insight,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 5. Combined Overview Endpoint
// GET /api/analytics/spending-behaviour/overview
// -----------------------------------------------------------------------------
router.get('/spending-behaviour/overview', async (req, res) => {
  try {
    const { match, start, end, timezone } = parseDateRange(req.query);
    const userMatch = { ...match, userId: req.user._id };

    // Run parallel queries across all dimensions for fast single-roundtrip loading
    const [overallStats, activeCount] = await Promise.all([
      Transaction.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: null,
            totalExpenditurePaise: { $sum: '$amountPaise' },
            transactionCount: { $sum: 1 },
            minDate: { $min: '$transactionDate' },
            maxDate: { $max: '$transactionDate' },
          },
        },
      ]),
      Transaction.countDocuments({ userId: req.user._id, deletedAt: null }),
    ]);

    const totalExpenditurePaise = overallStats[0]?.totalExpenditurePaise || 0;
    const transactionCount = overallStats[0]?.transactionCount || 0;
    const atvPaise = transactionCount > 0 ? Math.round(totalExpenditurePaise / transactionCount) : 0;

    res.json({
      hasData: transactionCount > 0,
      totalActiveInDb: activeCount,
      summary: {
        totalExpenditurePaise,
        transactionCount,
        atvPaise,
        minDate: overallStats[0]?.minDate || null,
        maxDate: overallStats[0]?.maxDate || null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 6. Feature 4: Anomaly Detection
// GET /api/analytics/anomaly-detection
// -----------------------------------------------------------------------------
router.get('/anomaly-detection', async (req, res) => {
  try {
    const { match, start, end, timezone = 'Asia/Kolkata' } = parseDateRange(req.query);
    const { severity: filterSeverity, status: filterStatus, method: filterMethod } = req.query;
    const userMatch = { ...match, userId: req.user._id };

    // Fetch all user expense transactions in range, populated with category
    const transactions = await Transaction.find(userMatch)
      .populate('categoryId', 'name icon color type')
      .sort({ transactionDate: -1, createdAt: -1 });

    const totalCount = transactions.length;

    if (totalCount < 3) {
      return res.json({
        summary: {
          totalTransactionsAnalyzed: totalCount,
          totalAnomaliesCount: 0,
          criticalCount: 0,
          highCount: 0,
          mediumCount: 0,
          pendingReviewCount: 0,
          reviewedCount: 0,
          dismissedCount: 0,
          totalAnomalousSpendPaise: 0,
          anomalousSpendPercentage: 0,
          mostAffectedCategory: null,
        },
        statistics: {
          meanPaise: 0,
          stdDevPaise: 0,
          q1Paise: 0,
          medianPaise: 0,
          q3Paise: 0,
          iqrPaise: 0,
          iqrUpperFencePaise: 0,
          iqrExtremeFencePaise: 0,
          dailyMeanPaise: 0,
          dailyStdDevPaise: 0,
          dailyThresholdPaise: 0,
        },
        flaggedTransactions: [],
        dailyAnomalies: [],
        methodsBreakdown: { zscore: 0, iqr: 0, category: 0, dailySpike: 0 },
        insufficientData: true,
        message: 'At least 3 expense transactions are required to calculate meaningful statistical variance and IQR.',
      });
    }

    // 1. Overall Statistics (Mean, StdDev, Quartiles, IQR)
    let totalSpendPaise = 0;
    const amounts = [];

    for (const tx of transactions) {
      totalSpendPaise += tx.amountPaise;
      amounts.push(tx.amountPaise);
    }

    const meanPaise = totalSpendPaise / totalCount;
    let sumSquaredDiff = 0;
    for (const amt of amounts) {
      sumSquaredDiff += Math.pow(amt - meanPaise, 2);
    }
    const stdDevPaise = Math.sqrt(sumSquaredDiff / totalCount);

    // Quartiles and IQR
    const sortedAmounts = [...amounts].sort((a, b) => a - b);
    const getPercentile = (arr, p) => {
      const idx = (arr.length - 1) * p;
      const lower = Math.floor(idx);
      const upper = Math.ceil(idx);
      const weight = idx - lower;
      return Math.round(arr[lower] * (1 - weight) + arr[upper] * weight);
    };

    const q1Paise = getPercentile(sortedAmounts, 0.25);
    const medianPaise = getPercentile(sortedAmounts, 0.50);
    const q3Paise = getPercentile(sortedAmounts, 0.75);
    const iqrPaise = Math.max(0, q3Paise - q1Paise);
    const iqrUpperFencePaise = Math.round(q3Paise + 1.5 * iqrPaise);
    const iqrExtremeFencePaise = Math.round(q3Paise + 3.0 * iqrPaise);

    // 2. Category-Specific Statistics
    const catBuckets = {};
    for (const tx of transactions) {
      const catId = tx.categoryId?._id?.toString() || 'uncategorized';
      if (!catBuckets[catId]) {
        catBuckets[catId] = {
          name: tx.categoryId?.name || 'Uncategorized',
          icon: tx.categoryId?.icon || '📦',
          color: tx.categoryId?.color || '#64748b',
          amounts: [],
          total: 0,
        };
      }
      catBuckets[catId].amounts.push(tx.amountPaise);
      catBuckets[catId].total += tx.amountPaise;
    }

    const catStats = {};
    for (const [catId, data] of Object.entries(catBuckets)) {
      const count = data.amounts.length;
      if (count >= 3) {
        const catMean = data.total / count;
        let catSqDiff = 0;
        for (const a of data.amounts) {
          catSqDiff += Math.pow(a - catMean, 2);
        }
        const catStd = Math.sqrt(catSqDiff / count);
        const sorted = [...data.amounts].sort((a, b) => a - b);
        const cQ1 = getPercentile(sorted, 0.25);
        const cQ3 = getPercentile(sorted, 0.75);
        const cIqr = Math.max(0, cQ3 - cQ1);
        catStats[catId] = {
          mean: catMean,
          std: catStd,
          q1: cQ1,
          q3: cQ3,
          iqr: cIqr,
          upperFence: Math.round(cQ3 + 1.5 * cIqr),
          count,
        };
      }
    }

    // 3. Daily Spending Aggregation and Spike Detection
    const dailySpendMap = {};
    const dateFormattedTransactions = {};

    for (const tx of transactions) {
      const d = new Date(tx.transactionDate);
      // Format YYYY-MM-DD in timezone
      let dateKey;
      try {
        const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
        dateKey = formatter.format(d);
      } catch (e) {
        dateKey = d.toISOString().split('T')[0];
      }

      dailySpendMap[dateKey] = (dailySpendMap[dateKey] || 0) + tx.amountPaise;
      if (!dateFormattedTransactions[dateKey]) dateFormattedTransactions[dateKey] = [];
      dateFormattedTransactions[dateKey].push(tx);
    }

    const dailyTotals = Object.values(dailySpendMap);
    const numActiveDays = dailyTotals.length;
    const dailyMeanPaise = numActiveDays > 0 ? dailyTotals.reduce((a, b) => a + b, 0) / numActiveDays : 0;

    let dailySqDiff = 0;
    for (const dt of dailyTotals) {
      dailySqDiff += Math.pow(dt - dailyMeanPaise, 2);
    }
    const dailyStdDevPaise = numActiveDays > 0 ? Math.sqrt(dailySqDiff / numActiveDays) : 0;
    const dailyThresholdPaise = Math.round(dailyMeanPaise + 2.0 * dailyStdDevPaise);

    // Identify anomalous days
    const anomalousDays = {};
    const dailyAnomaliesList = [];

    for (const [dateStr, totalPaise] of Object.entries(dailySpendMap)) {
      if (totalPaise > dailyThresholdPaise && totalPaise > dailyMeanPaise * 1.5) {
        const spikeMultiplier = dailyMeanPaise > 0 ? Math.round((totalPaise / dailyMeanPaise) * 10) / 10 : 1;
        anomalousDays[dateStr] = {
          totalPaise,
          spikeMultiplier,
          txCount: dateFormattedTransactions[dateStr]?.length || 0,
        };
        dailyAnomaliesList.push({
          date: dateStr,
          totalAmountPaise: totalPaise,
          dailyAveragePaise: Math.round(dailyMeanPaise),
          spikeMultiplier,
          transactionCount: dateFormattedTransactions[dateStr]?.length || 0,
        });
      }
    }
    dailyAnomaliesList.sort((a, b) => b.totalAmountPaise - a.totalAmountPaise);

    // 4. Evaluate each transaction across all 4 anomaly detectors
    const flaggedList = [];
    const methodsCount = { zscore: 0, iqr: 0, category: 0, dailySpike: 0 };
    const categoryAnomaliesCount = {};

    for (const tx of transactions) {
      const amount = tx.amountPaise;
      const catId = tx.categoryId?._id?.toString() || 'uncategorized';
      const catName = tx.categoryId?.name || 'Uncategorized';
      const catIcon = tx.categoryId?.icon || '📦';
      const catColor = tx.categoryId?.color || '#64748b';

      const detectedReasons = [];
      const methodsTriggered = [];

      // A. Z-Score Anomaly
      const zScore = stdDevPaise > 0 ? Math.round(((amount - meanPaise) / stdDevPaise) * 100) / 100 : 0;
      let isZScoreAnomaly = false;
      if (zScore >= 1.5) {
        isZScoreAnomaly = true;
        methodsTriggered.push('zscore');
        methodsCount.zscore++;
        detectedReasons.push({
          type: 'zscore',
          label: `Z-Score: ${zScore.toFixed(2)}σ`,
          detail: `Amount is ${zScore.toFixed(1)} standard deviations above the average (₹${(meanPaise / 100).toFixed(2)}).`,
        });
      }

      // B. IQR Anomaly
      let isIqrAnomaly = false;
      if (iqrPaise > 0 && amount > iqrUpperFencePaise) {
        isIqrAnomaly = true;
        methodsTriggered.push('iqr');
        methodsCount.iqr++;
        const excessPaise = amount - iqrUpperFencePaise;
        detectedReasons.push({
          type: 'iqr',
          label: 'IQR Outlier',
          detail: `Exceeds the statistical upper fence (Q3 + 1.5×IQR = ₹${(iqrUpperFencePaise / 100).toFixed(2)}) by ₹${(excessPaise / 100).toFixed(2)}.`,
        });
      }

      // C. Category-Based Anomaly
      let isCategoryAnomaly = false;
      const cStat = catStats[catId];
      if (cStat) {
        const catZ = cStat.std > 0 ? Math.round(((amount - cStat.mean) / cStat.std) * 100) / 100 : 0;
        if (catZ >= 2.0 || amount > cStat.upperFence) {
          isCategoryAnomaly = true;
          methodsTriggered.push('category');
          methodsCount.category++;
          const ratio = cStat.mean > 0 ? Math.round((amount / cStat.mean) * 10) / 10 : 1;
          detectedReasons.push({
            type: 'category',
            label: `${catName} Outlier (${ratio}× avg)`,
            detail: `Amount is ${ratio}× higher than your usual ${catName} expense (avg ₹${(cStat.mean / 100).toFixed(2)}).`,
          });
        }
      }

      // D. Daily Spending Anomaly Contributor
      let isDailySpike = false;
      let txDateKey;
      try {
        const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
        txDateKey = formatter.format(new Date(tx.transactionDate));
      } catch (e) {
        txDateKey = new Date(tx.transactionDate).toISOString().split('T')[0];
      }

      const daySpike = anomalousDays[txDateKey];
      if (daySpike && daySpike.totalPaise > 0) {
        const shareOfDay = amount / daySpike.totalPaise;
        if (shareOfDay >= 0.35 || amount >= dailyMeanPaise * 1.5) {
          isDailySpike = true;
          methodsTriggered.push('dailySpike');
          methodsCount.dailySpike++;
          detectedReasons.push({
            type: 'dailySpike',
            label: `Daily Spike (${daySpike.spikeMultiplier}× day)`,
            detail: `Contributed ${Math.round(shareOfDay * 100)}% of the ₹${(daySpike.totalPaise / 100).toFixed(2)} spending spike on ${txDateKey}.`,
          });
        }
      }

      // If flagged by ANY detector
      if (methodsTriggered.length > 0) {
        // Calculate Severity: critical, high, medium
        let severity = 'medium';
        if (zScore >= 3.0 || amount > iqrExtremeFencePaise || (cStat && amount >= cStat.mean * 4.0)) {
          severity = 'critical';
        } else if (zScore >= 2.0 || isIqrAnomaly || (cStat && amount >= cStat.mean * 2.5) || (daySpike && daySpike.spikeMultiplier >= 3.0)) {
          severity = 'high';
        } else {
          severity = 'medium';
        }

        categoryAnomaliesCount[catName] = (categoryAnomaliesCount[catName] || 0) + 1;

        // Plain English explanation synthesis
        let explanation = '';
        if (severity === 'critical') {
          explanation = `Critical Outlier: This ₹${(amount / 100).toFixed(2)} expense is ${zScore > 0 ? `${zScore.toFixed(1)}σ above average` : 'unusually massive'} and severely diverges from normal ledger patterns.`;
        } else if (severity === 'high') {
          explanation = `High Anomaly: This transaction significantly exceeds your expected expenditure envelope in ${catName} and across your general spending.`;
        } else {
          explanation = `Moderate Deviation: Noticeable uptick compared to your typical transaction size or daily pace.`;
        }

        flaggedList.push({
          _id: tx._id,
          amountPaise: tx.amountPaise,
          type: tx.type,
          categoryId: tx.categoryId?._id || catId,
          categoryName: catName,
          categoryIcon: catIcon,
          categoryColor: catColor,
          transactionDate: tx.transactionDate,
          time: tx.time,
          hasTime: tx.hasTime,
          paymentMethod: tx.paymentMethod,
          necessity: tx.necessity,
          description: tx.description || 'Expense',
          notes: tx.notes,
          reviewStatus: tx.reviewStatus || 'pending',
          reviewNote: tx.reviewNote || null,
          severity,
          zScore,
          methodsTriggered,
          detectedReasons,
          explanation,
        });
      }
    }

    // Sort flagged transactions by severity (critical first, then high, then medium) and amount descending
    const severityRank = { critical: 3, high: 2, medium: 1 };
    flaggedList.sort((a, b) => {
      const diff = severityRank[b.severity] - severityRank[a.severity];
      if (diff !== 0) return diff;
      return b.amountPaise - a.amountPaise;
    });

    // Compute Summary Totals
    let criticalCount = 0;
    let highCount = 0;
    let mediumCount = 0;
    let pendingReviewCount = 0;
    let reviewedCount = 0;
    let dismissedCount = 0;
    let totalAnomalousSpendPaise = 0;

    for (const f of flaggedList) {
      if (f.severity === 'critical') criticalCount++;
      if (f.severity === 'high') highCount++;
      if (f.severity === 'medium') mediumCount++;

      if (f.reviewStatus === 'reviewed') reviewedCount++;
      else if (f.reviewStatus === 'dismissed') dismissedCount++;
      else pendingReviewCount++;

      totalAnomalousSpendPaise += f.amountPaise;
    }

    // Most affected category
    let mostAffectedCategory = null;
    let maxCatAnomalies = 0;
    for (const [name, count] of Object.entries(categoryAnomaliesCount)) {
      if (count > maxCatAnomalies) {
        maxCatAnomalies = count;
        mostAffectedCategory = { name, count };
      }
    }

    // Apply optional query filters (severity, status, method)
    let filteredList = flaggedList;
    if (filterSeverity && filterSeverity !== 'all') {
      filteredList = filteredList.filter((f) => f.severity === filterSeverity);
    }
    if (filterStatus && filterStatus !== 'all') {
      filteredList = filteredList.filter((f) => f.reviewStatus === filterStatus);
    }
    if (filterMethod && filterMethod !== 'all') {
      filteredList = filteredList.filter((f) => f.methodsTriggered.includes(filterMethod));
    }

    const anomalousSpendPercentage = totalSpendPaise > 0
      ? Math.round((totalAnomalousSpendPaise / totalSpendPaise) * 1000) / 10
      : 0;

    res.json({
      summary: {
        totalTransactionsAnalyzed: totalCount,
        totalAnomaliesCount: flaggedList.length,
        criticalCount,
        highCount,
        mediumCount,
        pendingReviewCount,
        reviewedCount,
        dismissedCount,
        totalAnomalousSpendPaise,
        anomalousSpendPercentage,
        totalSpendPaise,
        mostAffectedCategory,
      },
      statistics: {
        meanPaise: Math.round(meanPaise),
        stdDevPaise: Math.round(stdDevPaise),
        q1Paise,
        medianPaise,
        q3Paise,
        iqrPaise,
        iqrUpperFencePaise,
        iqrExtremeFencePaise,
        dailyMeanPaise: Math.round(dailyMeanPaise),
        dailyStdDevPaise: Math.round(dailyStdDevPaise),
        dailyThresholdPaise,
        activeDaysCount: numActiveDays,
      },
      methodsBreakdown: methodsCount,
      dailyAnomalies: dailyAnomaliesList,
      flaggedTransactions: filteredList,
      insufficientData: false,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// PATCH /api/analytics/anomaly-detection/:id/review
// Update review status of an anomalous transaction
// -----------------------------------------------------------------------------
router.patch('/anomaly-detection/:id/review', async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!['pending', 'reviewed', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Status must be one of: pending, reviewed, dismissed' });
    }

    const updates = { reviewStatus: status };
    if (note !== undefined) updates.reviewNote = note;

    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, deletedAt: null },
      updates,
      { new: true }
    ).populate('categoryId', 'name icon color type');

    if (!tx) return res.status(404).json({ error: 'Transaction not found' });

    res.json({
      success: true,
      transactionId: tx._id,
      reviewStatus: tx.reviewStatus,
      reviewNote: tx.reviewNote,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

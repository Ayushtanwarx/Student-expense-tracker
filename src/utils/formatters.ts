import { CURRENCIES } from '../constants/defaults';
import { Category, CurrencyCode, Expense, PaymentMethod } from '../types/expense';

/**
 * Returns today's date as a local YYYY-MM-DD string.
 */
export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Validates that a string is a real calendar date in YYYY-MM-DD format.
 */
export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Formats a YYYY-MM-DD string into a human-friendly label (e.g., "Today", "Yesterday", "12 Dec 2026").
 */
export function formatDateHeading(isoDate: string): string {
  if (!isValidISODate(isoDate)) return 'Unknown Date';
  const today = getTodayISO();
  if (isoDate === today) return 'Today';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayISO = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (isoDate === yesterdayISO) return 'Yesterday';

  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: y !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatShortDate(isoDate: string): string {
  if (!isValidISODate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

/**
 * Returns the Monday of the current week as YYYY-MM-DD.
 */
export function getStartOfWeekISO(): string {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon...
  const diff = day === 0 ? 6 : day - 1;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

export function getMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getPreviousMonthKey(date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  return getMonthKey(prev);
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Returns the last 7 calendar days (oldest to today) for the bar chart.
 */
export function getLast7Days(): { iso: string; label: string }[] {
  const result: { iso: string; label: string }[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const label =
      i === 0 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' });
    result.push({ iso, label });
  }
  return result;
}

/**
 * Formats an amount using the selected currency with clean edge-case handling
 * for huge numbers, decimals, and negative values.
 */
export function formatCurrency(
  amount: number,
  currencyCode: CurrencyCode,
  options: { compact?: boolean } = {}
): string {
  const config = CURRENCIES[currencyCode] ?? CURRENCIES.INR;
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';

  if (options.compact && abs >= 1000) {
    if (currencyCode === 'INR') {
      if (abs >= 10_000_000) return `${sign}${config.symbol}${(abs / 10_000_000).toFixed(1)}Cr`;
      if (abs >= 100_000) return `${sign}${config.symbol}${(abs / 100_000).toFixed(1)}L`;
      return `${sign}${config.symbol}${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
    }
    if (abs >= 1_000_000) return `${sign}${config.symbol}${(abs / 1_000_000).toFixed(1)}M`;
    return `${sign}${config.symbol}${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  }

  // Show decimals only when fractional cents/paise exist
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;
  try {
    const formatted = new Intl.NumberFormat(config.locale, {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(abs);
    return `${sign}${config.symbol}${formatted}`;
  } catch {
    return `${sign}${config.symbol}${abs.toFixed(hasDecimals ? 2 : 0)}`;
  }
}

/**
 * Serializes expenses to RFC-4180 compliant CSV.
 */
export function exportExpensesToCSV(expenses: Expense[], categories: Category[]): string {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const escape = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const header = ['Date', 'Category', 'Amount', 'Payment Method', 'Note'];
  const rows = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .map((exp) => [
      exp.date,
      escape(categoryMap.get(exp.categoryId) ?? 'Other'),
      String(exp.amount),
      exp.paymentMethod,
      escape(exp.note || ''),
    ]);

  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export interface CSVImportResult {
  imported: Expense[];
  skippedCount: number;
  error?: string;
}

/**
 * Parses CSV text into validated Expense items.
 * Expected columns: Date, Category, Amount, Payment Method, Note (header row optional).
 */
export function parseExpensesCSV(csvText: string, categories: Category[]): CSVImportResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { imported: [], skippedCount: 0, error: 'The selected CSV file is empty.' };
  }

  const categoryByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
  const firstCols = parseCSVLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols.includes('date') ||
    firstCols.includes('amount') ||
    firstCols.includes('category');

  const startIndex = hasHeader ? 1 : 0;
  const imported: Expense[] = [];
  let skippedCount = 0;
  const now = Date.now();

  for (let i = startIndex; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length < 3) {
      skippedCount++;
      continue;
    }

    const [rawDate, rawCategory, rawAmount, rawMethod = 'UPI', rawNote = ''] = cols;
    const cleanedAmount = Number(rawAmount.replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(cleanedAmount) || cleanedAmount <= 0 || cleanedAmount > 100_000_000) {
      skippedCount++;
      continue;
    }

    // Normalize date: accept YYYY-MM-DD or parseable date strings
    let isoDate = rawDate;
    if (!isValidISODate(isoDate)) {
      const parsed = new Date(rawDate);
      if (Number.isNaN(parsed.getTime())) {
        skippedCount++;
        continue;
      }
      isoDate = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
    }

    const catKey = rawCategory.toLowerCase();
    const categoryId = categoryByName.get(catKey) ?? 'other';

    const methodNorm = rawMethod.trim().toLowerCase();
    let paymentMethod: PaymentMethod = 'UPI';
    if (methodNorm === 'cash') paymentMethod = 'Cash';
    else if (methodNorm === 'card') paymentMethod = 'Card';

    imported.push({
      id: `imp-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      amount: Math.round(cleanedAmount * 100) / 100,
      categoryId,
      date: isoDate,
      note: rawNote.slice(0, 120),
      paymentMethod,
      createdAt: now - i,
    });
  }

  return { imported, skippedCount };
}

export interface InsightsSummary {
  currentMonthTotal: number;
  previousMonthTotal: number;
  monthChangePercent: number | null;
  averageDailySpend: number;
  projectedMonthTotal: number;
  topCategories: { category: Category; amount: number; share: number }[];
  categoryComparison: {
    category: Category;
    current: number;
    previous: number;
    changePercent: number | null;
  }[];
  tips: string[];
}

/**
 * Computes real-time financial insights and actionable student tips from transaction history.
 */
export function computeInsights(
  expenses: Expense[],
  categories: Category[],
  monthlyBudget: number,
  currencyCode: CurrencyCode
): InsightsSummary {
  const now = new Date();
  const currentMonthKey = getMonthKey(now);
  const prevMonthKey = getPreviousMonthKey(now);
  const daysElapsed = Math.max(1, now.getDate());
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  const currentMonthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
  const prevMonthExpenses = expenses.filter((e) => e.date.startsWith(prevMonthKey));

  const currentMonthTotal = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const previousMonthTotal = prevMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const monthChangePercent =
    previousMonthTotal > 0
      ? Math.round(((currentMonthTotal - previousMonthTotal) / previousMonthTotal) * 100)
      : null;

  const averageDailySpend = currentMonthTotal / daysElapsed;
  const projectedMonthTotal = averageDailySpend * daysInMonth;

  const currByCat = new Map<string, number>();
  const prevByCat = new Map<string, number>();

  for (const e of currentMonthExpenses) {
    currByCat.set(e.categoryId, (currByCat.get(e.categoryId) ?? 0) + e.amount);
  }
  for (const e of prevMonthExpenses) {
    prevByCat.set(e.categoryId, (prevByCat.get(e.categoryId) ?? 0) + e.amount);
  }

  const topCategories = categories
    .map((category) => {
      const amount = currByCat.get(category.id) ?? 0;
      const share = currentMonthTotal > 0 ? Math.round((amount / currentMonthTotal) * 100) : 0;
      return { category, amount, share };
    })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  const categoryComparison = categories
    .map((category) => {
      const current = currByCat.get(category.id) ?? 0;
      const previous = prevByCat.get(category.id) ?? 0;
      const changePercent =
        previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
      return { category, current, previous, changePercent };
    })
    .filter((item) => item.current > 0 || item.previous > 0)
    .sort((a, b) => Math.max(b.current, b.previous) - Math.max(a.current, a.previous));

  const tips: string[] = [];

  if (currentMonthExpenses.length === 0) {
    tips.push('Log your first few expenses this month to unlock personalized spending patterns.');
  } else {
    // 1. Category spike/drop vs last month
    const biggestIncrease = [...categoryComparison]
      .filter((c) => c.changePercent !== null && c.changePercent >= 15 && c.current >= 100)
      .sort((a, b) => (b.changePercent ?? 0) - (a.changePercent ?? 0))[0];

    if (biggestIncrease) {
      tips.push(
        `You spent ${biggestIncrease.changePercent}% more on ${biggestIncrease.category.name} than last month.`
      );
    }

    const biggestDrop = [...categoryComparison]
      .filter((c) => c.changePercent !== null && c.changePercent <= -15 && c.previous >= 100)
      .sort((a, b) => (a.changePercent ?? 0) - (b.changePercent ?? 0))[0];

    if (biggestDrop) {
      tips.push(
        `Nice discipline: ${biggestDrop.category.name} spending is down ${Math.abs(biggestDrop.changePercent ?? 0)}% compared to last month.`
      );
    }

    // 2. Budget pacing tip
    if (monthlyBudget > 0) {
      if (projectedMonthTotal > monthlyBudget) {
        const overage = projectedMonthTotal - monthlyBudget;
        tips.push(
          `At ${formatCurrency(averageDailySpend, currencyCode)}/day, you are pacing about ${formatCurrency(overage, currencyCode)} over your monthly budget.`
        );
      } else {
        const buffer = monthlyBudget - projectedMonthTotal;
        tips.push(
          `At your current daily pace (${formatCurrency(averageDailySpend, currencyCode)}/day), you are on track to save ${formatCurrency(buffer, currencyCode)} under budget.`
        );
      }
    }

    // 3. Top category share tip
    if (topCategories[0] && topCategories[0].share >= 35) {
      tips.push(
        `${topCategories[0].category.name} makes up ${topCategories[0].share}% of your spending this month (${formatCurrency(topCategories[0].amount, currencyCode)}).`
      );
    }

    // 4. Payment method habit tip
    const methodCounts = new Map<PaymentMethod, number>();
    for (const e of currentMonthExpenses) {
      methodCounts.set(e.paymentMethod, (methodCounts.get(e.paymentMethod) ?? 0) + 1);
    }
    const dominantMethod = [...methodCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (dominantMethod && currentMonthExpenses.length >= 3) {
      const pct = Math.round((dominantMethod[1] / currentMonthExpenses.length) * 100);
      tips.push(
        `${dominantMethod[0]} is your most used payment method (${pct}% of this month's entries).`
      );
    }
  }

  return {
    currentMonthTotal,
    previousMonthTotal,
    monthChangePercent,
    averageDailySpend,
    projectedMonthTotal,
    topCategories,
    categoryComparison,
    tips: tips.slice(0, 4),
  };
}

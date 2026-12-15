import {
  BudgetConfig,
  Category,
  CategoryIconKey,
  CurrencyCode,
  CurrencyConfig,
  Expense,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
} from '../types/expense';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  JPY: { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'ja-JP' },
};

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card'] as const;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food', icon: 'utensils', color: '#0D9488' },
  { id: 'transport', name: 'Transport', icon: 'bus', color: '#4F46E5' },
  { id: 'books', name: 'Books & Stationery', icon: 'book-open', color: '#0284C7' },
  { id: 'rent', name: 'Rent', icon: 'home', color: '#D97706' },
  { id: 'recharge', name: 'Recharge & Internet', icon: 'smartphone', color: '#7C3AED' },
  { id: 'entertainment', name: 'Entertainment', icon: 'film', color: '#E11D48' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', color: '#EA580C' },
  { id: 'health', name: 'Health', icon: 'heart-pulse', color: '#16A34A' },
  { id: 'other', name: 'Other', icon: 'package', color: '#64748B' },
];

export const CUSTOM_ICON_OPTIONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'coffee', label: 'Cafe' },
  { key: 'gamepad', label: 'Gaming' },
  { key: 'music', label: 'Music' },
  { key: 'dumbbell', label: 'Fitness' },
  { key: 'plane', label: 'Travel' },
  { key: 'gift', label: 'Gifts' },
  { key: 'graduation-cap', label: 'Tuition' },
  { key: 'shirt', label: 'Laundry' },
  { key: 'utensils', label: 'Meals' },
  { key: 'book-open', label: 'Study' },
  { key: 'smartphone', label: 'Tech' },
  { key: 'package', label: 'Misc' },
];

export const CUSTOM_COLOR_SWATCHES = [
  '#0D9488',
  '#4F46E5',
  '#0284C7',
  '#16A34A',
  '#D97706',
  '#E11D48',
  '#7C3AED',
  '#EA580C',
  '#0891B2',
  '#475569',
];

export const DEFAULT_BUDGET: BudgetConfig = {
  monthlyLimit: 12000,
  categoryLimits: {
    food: 3500,
    transport: 1200,
    entertainment: 1000,
  },
};

export const DEFAULT_SAVINGS_GOAL: SavingsGoal = {
  id: 'goal-laptop',
  name: 'New Laptop',
  targetAmount: 40000,
  savedAmount: 14500,
};

export const EMPTY_BUDGET: BudgetConfig = {
  monthlyLimit: 10000,
  categoryLimits: {},
};

/**
 * Formats a Date object as local YYYY-MM-DD without timezone drift.
 */
function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toLocalISODate(d);
}

function sameMonthOrClamp(day: number, monthsBack = 0): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, maxDay));
  // If in current month and target date is in the future, clamp to today
  if (monthsBack === 0 && target > now) {
    return toLocalISODate(now);
  }
  return toLocalISODate(target);
}

/**
 * Generates realistic student expenses anchored relative to today's date
 * so Dashboard, 7-day chart, and Month-over-Month Insights are immediately meaningful.
 */
export function createSampleExpenses(): Expense[] {
  const now = Date.now();
  const list: Omit<Expense, 'id' | 'createdAt'>[] = [
    { amount: 85, categoryId: 'food', date: daysAgo(0), note: 'Canteen masala dosa & chai', paymentMethod: 'UPI' },
    { amount: 40, categoryId: 'transport', date: daysAgo(0), note: 'Metro to campus', paymentMethod: 'UPI' },
    { amount: 220, categoryId: 'books', date: daysAgo(1), note: 'Lab manual & spiral notebooks', paymentMethod: 'Cash' },
    { amount: 145, categoryId: 'food', date: daysAgo(1), note: 'Evening mess snacks & fruit juice', paymentMethod: 'UPI' },
    { amount: 65, categoryId: 'transport', date: daysAgo(2), note: 'Shared auto with classmates', paymentMethod: 'Cash' },
    { amount: 349, categoryId: 'recharge', date: daysAgo(2), note: 'Monthly mobile data pack', paymentMethod: 'UPI' },
    { amount: 280, categoryId: 'entertainment', date: daysAgo(3), note: 'Weekend movie ticket', paymentMethod: 'Card' },
    { amount: 180, categoryId: 'food', date: daysAgo(3), note: 'Cold coffee & sandwich', paymentMethod: 'UPI' },
    { amount: 420, categoryId: 'health', date: daysAgo(4), note: 'Pharmacy vitamins & cold meds', paymentMethod: 'Card' },
    { amount: 110, categoryId: 'food', date: daysAgo(4), note: 'Hostel night canteen Maggi', paymentMethod: 'UPI' },
    { amount: 590, categoryId: 'shopping', date: daysAgo(5), note: 'USB-C cable & desk organizer', paymentMethod: 'Card' },
    { amount: 95, categoryId: 'transport', date: daysAgo(6), note: 'Bus pass top-up', paymentMethod: 'Cash' },
    { amount: 4500, categoryId: 'rent', date: sameMonthOrClamp(2, 0), note: 'Hostel / PG monthly rent share', paymentMethod: 'UPI' },
    { amount: 650, categoryId: 'food', date: sameMonthOrClamp(5, 0), note: 'Weekly tiffin & groceries', paymentMethod: 'UPI' },
    { amount: 480, categoryId: 'books', date: sameMonthOrClamp(7, 0), note: 'Used Engineering Mathematics textbook', paymentMethod: 'Cash' },
    // Previous month entries for Month-over-Month Insights
    { amount: 4500, categoryId: 'rent', date: sameMonthOrClamp(2, 1), note: 'Hostel / PG monthly rent share', paymentMethod: 'UPI' },
    { amount: 1950, categoryId: 'food', date: sameMonthOrClamp(9, 1), note: 'Mess bill & campus cafes', paymentMethod: 'UPI' },
    { amount: 640, categoryId: 'transport', date: sameMonthOrClamp(12, 1), note: 'Monthly metro & bus commute', paymentMethod: 'Cash' },
    { amount: 349, categoryId: 'recharge', date: sameMonthOrClamp(15, 1), note: 'Mobile data recharge', paymentMethod: 'UPI' },
    { amount: 750, categoryId: 'entertainment', date: sameMonthOrClamp(19, 1), note: 'College fest pass & outing', paymentMethod: 'Card' },
    { amount: 520, categoryId: 'books', date: sameMonthOrClamp(22, 1), note: 'Printouts & project binding', paymentMethod: 'Cash' },
  ];

  return list.map((item, idx) => ({
    ...item,
    id: `sample-exp-${idx + 1}`,
    createdAt: now - idx * 3600_000,
  }));
}

export function createSampleRecurring(): RecurringExpense[] {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return [
    {
      id: 'rec-rent',
      title: 'PG / Hostel Rent',
      amount: 4500,
      categoryId: 'rent',
      paymentMethod: 'UPI',
      dayOfMonth: 2,
      lastAppliedMonth: currentMonth,
      active: true,
    },
    {
      id: 'rec-wifi',
      title: 'Room Wi-Fi Share',
      amount: 399,
      categoryId: 'recharge',
      paymentMethod: 'UPI',
      dayOfMonth: 10,
      lastAppliedMonth: undefined,
      active: true,
    },
  ];
}

export function createSampleSplits(): SplitExpense[] {
  return [
    {
      id: 'split-1',
      title: 'Friday Pizza & Drinks Night',
      totalAmount: 960,
      myShare: 320,
      date: daysAgo(2),
      categoryId: 'food',
      participants: [
        { name: 'Rohan', share: 320, settled: false },
        { name: 'Meera', share: 320, settled: true },
      ],
      createdAt: Date.now() - 172800_000,
    },
    {
      id: 'split-2',
      title: 'Room Electricity Bill',
      totalAmount: 1400,
      myShare: 700,
      date: daysAgo(5),
      categoryId: 'rent',
      participants: [{ name: 'Kabir', share: 700, settled: false }],
      createdAt: Date.now() - 432000_000,
    },
  ];
}

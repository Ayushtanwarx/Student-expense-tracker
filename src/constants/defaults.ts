import {
  BadgeDefinition,
  BudgetConfig,
  Category,
  CategoryIconKey,
  CurrencyCode,
  CurrencyConfig,
  Expense,
  GamificationState,
  IncomeEntry,
  IncomeSource,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
} from '../types/expense';

export const INCOME_SOURCES: IncomeSource[] = [
  'Parents',
  'Pocket Money',
  'Scholarship',
  'Part-time',
  'Gift / Refund',
  'Other',
];

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  JPY: { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'ja-JP' },
};

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card'] as const;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food', icon: 'utensils', color: '#8B5CF6' },
  { id: 'transport', name: 'Transport', icon: 'bus', color: '#38BDF8' },
  { id: 'books', name: 'Books & Stationery', icon: 'book-open', color: '#22C55E' },
  { id: 'rent', name: 'Rent', icon: 'home', color: '#FB923C' },
  { id: 'recharge', name: 'Recharge & Internet', icon: 'smartphone', color: '#A855F7' },
  { id: 'entertainment', name: 'Entertainment', icon: 'film', color: '#EC4899' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', color: '#F59E0B' },
  { id: 'health', name: 'Health', icon: 'heart-pulse', color: '#10B981' },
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
  '#8B5CF6',
  '#38BDF8',
  '#22C55E',
  '#FB923C',
  '#EC4899',
  '#0D9488',
  '#6366F1',
  '#F59E0B',
  '#10B981',
  '#475569',
];

export const AVATAR_PRESETS = [
  { id: 'violet', label: 'Violet', bg: 'from-violet-500 to-purple-600' },
  { id: 'sky', label: 'Sky', bg: 'from-sky-400 to-blue-600' },
  { id: 'emerald', label: 'Mint', bg: 'from-emerald-400 to-teal-600' },
  { id: 'sunset', label: 'Sunset', bg: 'from-orange-400 to-rose-500' },
  { id: 'berry', label: 'Berry', bg: 'from-fuchsia-500 to-pink-600' },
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

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_step',
    title: 'First Step',
    description: 'Log your very first expense',
    color: '#8B5CF6',
    xpReward: 30,
  },
  {
    id: 'streak_3',
    title: '3-Day Flame',
    description: 'Maintain a 3-day logging streak',
    color: '#FB923C',
    xpReward: 75,
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    description: 'Reach a 7-day logging streak',
    color: '#EC4899',
    xpReward: 150,
  },
  {
    id: 'budget_guardian',
    title: 'Budget Guardian',
    description: 'Keep monthly spend under 75% of budget',
    color: '#22C55E',
    xpReward: 80,
  },
  {
    id: 'goal_getter',
    title: 'Goal Getter',
    description: 'Save money toward a Savings Goal',
    color: '#38BDF8',
    xpReward: 60,
  },
  {
    id: 'bill_splitter',
    title: 'Fair Splitter',
    description: 'Split a bill with friends or roommates',
    color: '#6366F1',
    xpReward: 50,
  },
  {
    id: 'quiz_whiz',
    title: 'Quiz Whiz',
    description: 'Score 4/5 or higher in Budget Trivia',
    color: '#F59E0B',
    xpReward: 90,
  },
  {
    id: 'spin_champion',
    title: 'Spin Champion',
    description: 'Complete a Daily Spin Challenge',
    color: '#10B981',
    xpReward: 70,
  },
];

export const SPIN_CHALLENGES = [
  { title: 'Skip one cafe/snack purchase today', rewardXp: 50, color: '#8B5CF6' },
  { title: 'Pack lunch or eat at mess instead of ordering', rewardXp: 60, color: '#38BDF8' },
  { title: 'Review all 3 top spending categories', rewardXp: 35, color: '#22C55E' },
  { title: 'Move ₹50 into your Savings Goal', rewardXp: 70, color: '#FB923C' },
  { title: 'Log every cash & UPI payment today', rewardXp: 45, color: '#EC4899' },
  { title: 'Instant Bonus XP Boost!', rewardXp: 40, color: '#6366F1' },
];

export interface TriviaQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    question: 'In the 50/30/20 rule, what does the 20% stand for?',
    options: ['Entertainment', 'Savings & Goals', 'Food & Dining', 'Subscriptions'],
    correctIndex: 1,
    explanation: '50% goes to needs, 30% to wants, and 20% to savings and future goals.',
  },
  {
    question: 'Which habit saves a college student the most over a semester?',
    options: [
      'Ignoring small UPI snacks under ₹100',
      'Tracking daily micro-spends & capping food delivery',
      'Paying only by credit card',
      'Never checking monthly statements',
    ],
    correctIndex: 1,
    explanation: 'Small daily ₹80–₹150 UPI snacks quietly add up to ₹3,000+ per month!',
  },
  {
    question: 'If your monthly food budget is ₹3,000, what is a safe daily average?',
    options: ['₹50/day', '₹100/day', '₹250/day', '₹400/day'],
    correctIndex: 1,
    explanation: '₹3,000 divided across 30 days equals ₹100 per day.',
  },
  {
    question: 'What is the best time to set aside money for a Savings Goal like a laptop?',
    options: [
      'Right when you receive your monthly allowance',
      'Only if anything is left on the 31st',
      'By borrowing from friends',
      'After buying impulse sale items',
    ],
    correctIndex: 0,
    explanation: 'Paying yourself first ensures your savings goal grows every single month.',
  },
  {
    question: 'Before buying something on a flash sale, the 24-hour rule suggests:',
    options: [
      'Buying two in case it sells out',
      'Waiting 24 hours to check if you truly need it',
      'Asking for express 10-minute delivery',
      'Deleting your budget app',
    ],
    correctIndex: 1,
    explanation: 'Waiting 24 hours eliminates most impulse purchases and saves serious cash.',
  },
];

export interface ImpulseItem {
  name: string;
  priceLabel: string;
  kind: 'need' | 'want';
}

export const IMPULSE_ITEMS: ImpulseItem[] = [
  { name: 'Semester Textbook', priceLabel: '₹450', kind: 'need' },
  { name: 'Midnight Bubble Tea', priceLabel: '₹240', kind: 'want' },
  { name: 'Monthly Metro Pass', priceLabel: '₹600', kind: 'need' },
  { name: 'Flash Sale Gaming Skin', priceLabel: '₹499', kind: 'want' },
  { name: 'Hostel Mess Fee', priceLabel: '₹2,800', kind: 'need' },
  { name: 'Fancy Iced Frappe', priceLabel: '₹290', kind: 'want' },
  { name: 'Lab Coat & Record Book', priceLabel: '₹320', kind: 'need' },
  { name: 'Limited Edition Sneakers', priceLabel: '₹3,200', kind: 'want' },
  { name: 'Mobile Data Recharge', priceLabel: '₹299', kind: 'need' },
  { name: 'Late-Night Pizza Combo', priceLabel: '₹550', kind: 'want' },
  { name: 'Pharmacy Fever Meds', priceLabel: '₹180', kind: 'need' },
  { name: 'Concert VIP Upgrade', priceLabel: '₹1,500', kind: 'want' },
];

export function computeLevel(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const levels = [
    { level: 1, title: 'Penny Rookie', minXp: 0 },
    { level: 2, title: 'Smart Tracker', minXp: 120 },
    { level: 3, title: 'Budget Ninja', minXp: 300 },
    { level: 4, title: 'Savings Pro', minXp: 550 },
    { level: 5, title: 'Campus CFO', minXp: 900 },
  ];

  let active = levels[0];
  let next = levels[1];
  for (let i = 0; i < levels.length; i++) {
    if (xp >= levels[i].minXp) {
      active = levels[i];
      next = levels[i + 1] ?? { level: levels[i].level + 1, title: 'Legend', minXp: levels[i].minXp + 400 };
    }
  }

  const span = Math.max(1, next.minXp - active.minXp);
  const progressPct = Math.min(100, Math.round(((xp - active.minXp) / span) * 100));

  return {
    level: active.level,
    title: active.title,
    currentLevelXp: xp - active.minXp,
    nextLevelXp: span,
    progressPct,
  };
}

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

export function createInitialGamification(): GamificationState {
  return {
    xp: 165,
    currentStreak: 3,
    longestStreak: 5,
    lastActiveDate: daysAgo(0),
    unlockedBadges: ['first_step', 'streak_3'],
    dailyChallenge: null,
    quizHighScore: 0,
    arcadeHighScore: 0,
    spinsCount: 0,
  };
}

export function createEmptyGamification(): GamificationState {
  return {
    xp: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    unlockedBadges: [],
    dailyChallenge: null,
    quizHighScore: 0,
    arcadeHighScore: 0,
    spinsCount: 0,
  };
}

function sameMonthOrClamp(day: number, monthsBack = 0): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, maxDay));
  if (monthsBack === 0 && target > now) {
    return toLocalISODate(now);
  }
  return toLocalISODate(target);
}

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

export function createSampleIncomes(): IncomeEntry[] {
  const now = Date.now();
  return [
    {
      id: 'sample-inc-1',
      amount: 10000,
      source: 'Parents',
      date: sameMonthOrClamp(1, 0),
      note: 'Monthly pocket money from parents',
      paymentMethod: 'UPI',
      createdAt: now - 1000,
    },
    {
      id: 'sample-inc-2',
      amount: 1500,
      source: 'Part-time',
      date: daysAgo(3),
      note: 'Weekend coding tutoring',
      paymentMethod: 'UPI',
      createdAt: now - 2000,
    },
    {
      id: 'sample-inc-3',
      amount: 8000,
      source: 'Parents',
      date: sameMonthOrClamp(1, 1),
      note: 'Last month allowance from home',
      paymentMethod: 'UPI',
      createdAt: now - 3000,
    },
  ];
}

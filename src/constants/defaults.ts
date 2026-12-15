import {
  BadgeDefinition,
  BudgetConfig,
  Category,
  CategoryIconKey,
  CurrencyCode,
  CurrencyConfig,
  GamificationState,
  IncomeSource,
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

export const EMPTY_BUDGET: BudgetConfig = {
  monthlyLimit: 10000,
  categoryLimits: {},
};

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'welcome_join',
    title: 'Welcome Member',
    description: 'Free starter 3D badge for joining StudentSpend',
    color: '#14B8A6',
    metal: 'teal',
  },
  {
    id: 'first_step',
    title: 'First Expense',
    description: 'Free starter 3D badge for adding your first expense',
    color: '#8B5CF6',
    metal: 'violet',
  },
  {
    id: 'monthly_goal',
    title: 'Monthly Goal Master',
    description: 'Complete your savings goal or finish a month within budget',
    color: '#F59E0B',
    metal: 'gold',
  },
  {
    id: 'goal_getter',
    title: 'Goal Achiever',
    description: 'Start saving money toward your personal savings goal',
    color: '#0EA5E9',
    metal: 'sky',
  },
  {
    id: 'streak_3',
    title: '3-Day Flame',
    description: 'Maintain a real 3-day daily tracking streak',
    color: '#F97316',
    metal: 'amber',
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    description: 'Maintain a real 7-day daily tracking streak',
    color: '#EC4899',
    metal: 'rose',
  },
  {
    id: 'budget_guardian',
    title: 'Budget Guardian',
    description: 'Log 3+ expenses & stay under 75% of your monthly budget',
    color: '#10B981',
    metal: 'emerald',
  },
  {
    id: 'bill_splitter',
    title: 'Fair Splitter',
    description: 'Split a bill equally with friends or roommates',
    color: '#6366F1',
    metal: 'indigo',
  },
];

export function createEmptyGamification(): GamificationState {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    unlockedBadges: [],
    badgeRecords: {},
    monthlyTrophies: [],
  };
}

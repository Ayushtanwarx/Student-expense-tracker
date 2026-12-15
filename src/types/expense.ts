/**
 * Core TypeScript interfaces for StudentSpend.
 * All application state is persisted locally in the browser via localStorage.
 */

export type PaymentMethod = 'UPI' | 'Cash' | 'Card';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export type AppTab =
  | 'dashboard'
  | 'transactions'
  | 'budget'
  | 'insights'
  | 'games'
  | 'settings';

export type CategoryIconKey =
  | 'utensils'
  | 'bus'
  | 'book-open'
  | 'home'
  | 'smartphone'
  | 'film'
  | 'shopping-bag'
  | 'heart-pulse'
  | 'package'
  | 'coffee'
  | 'gamepad'
  | 'music'
  | 'dumbbell'
  | 'plane'
  | 'gift'
  | 'graduation-cap'
  | 'shirt';

export interface UserProfile {
  name: string;
  mobile: string;
  institution: string;
  courseOrGrade: string;
  email?: string;
  avatarId: string;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string; // Hex color used for charts and subtle icon accents
  isCustom?: boolean;
}

export interface Expense {
  id: string;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD local date string
  note: string;
  paymentMethod: PaymentMethod;
  createdAt: number;
  recurringId?: string;
}

export interface BudgetConfig {
  monthlyLimit: number;
  categoryLimits: Record<string, number>; // categoryId -> monthly limit
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
}

export interface RecurringExpense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethod: PaymentMethod;
  dayOfMonth: number; // 1 - 28
  lastAppliedMonth?: string; // YYYY-MM
  active: boolean;
}

export interface SplitParticipant {
  name: string;
  share: number;
  settled: boolean;
}

export interface SplitExpense {
  id: string;
  title: string;
  totalAmount: number;
  myShare: number;
  date: string; // YYYY-MM-DD
  categoryId: string;
  participants: SplitParticipant[];
  createdAt: number;
}

export type BadgeId =
  | 'first_step'
  | 'streak_3'
  | 'streak_7'
  | 'budget_guardian'
  | 'goal_getter'
  | 'bill_splitter'
  | 'quiz_whiz'
  | 'spin_champion';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  description: string;
  color: string;
  xpReward: number;
}

export interface DailyChallenge {
  date: string; // YYYY-MM-DD
  title: string;
  rewardXp: number;
  completed: boolean;
}

export interface GamificationState {
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  unlockedBadges: BadgeId[];
  dailyChallenge: DailyChallenge | null;
  quizHighScore: number;
  arcadeHighScore: number;
  spinsCount: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'error';
}

/**
 * Core TypeScript interfaces for StudentSpend.
 * All application state is persisted locally in the browser via localStorage.
 */

export type PaymentMethod = 'UPI' | 'Cash' | 'Card';

export type FixedFrequency = 'daily' | 'monthly' | 'yearly';

export type IncomeSource =
  | 'Parents'
  | 'Pocket Money'
  | 'Scholarship'
  | 'Part-time'
  | 'Gift / Refund'
  | 'Other';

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
  | 'badges'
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
  avatarId: string;
  photoUrl?: string;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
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

/**
 * Inward money added to the student's wallet (e.g., from parents, scholarship, refund).
 */
export interface IncomeEntry {
  id: string;
  amount: number;
  source: IncomeSource;
  date: string; // YYYY-MM-DD
  note: string;
  paymentMethod: PaymentMethod;
  createdAt: number;
}

export interface BudgetConfig {
  monthlyLimit: number;
  categoryLimits: Record<string, number>;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
}

/**
 * Fixed / Auto-deducted expense billed on a Daily, Monthly, or Yearly cadence.
 */
export interface RecurringExpense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethod: PaymentMethod;
  frequency: FixedFrequency;
  startDate: string; // YYYY-MM-DD
  lastAppliedPeriod?: string; // Daily: YYYY-MM-DD, Monthly: YYYY-MM, Yearly: YYYY
  active: boolean;
}

export type SplitRequestStatus = 'pending' | 'accepted' | 'declined';

export interface SplitParticipant {
  name: string;
  share: number;
  settled: boolean;
  accountId?: string;
  status?: SplitRequestStatus;
}

export interface SplitExpense {
  id: string;
  title: string;
  totalAmount: number;
  myShare: number;
  date: string;
  categoryId: string;
  participants: SplitParticipant[];
  createdAt: number;
  senderExpenseId?: string;
}

export interface SplitRequest {
  id: string;
  splitId: string;
  title: string;
  totalAmount: number;
  shareAmount: number;
  categoryId: string;
  categoryName: string;
  paymentMethod: PaymentMethod;
  date: string;
  senderAccountId: string;
  senderName: string;
  senderAvatarId: string;
  senderPhotoUrl?: string;
  recipientAccountId: string;
  recipientName: string;
  status: SplitRequestStatus;
  createdAt: number;
  respondedAt?: number;
  senderNotified?: boolean;
  deductedExpenseId?: string;
}

export type BadgeId =
  | 'welcome_join'
  | 'monthly_goal'
  | 'first_step'
  | 'streak_3'
  | 'streak_7'
  | 'budget_guardian'
  | 'goal_getter'
  | 'bill_splitter';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  description: string;
  color: string;
  metal: 'gold' | 'violet' | 'amber' | 'rose' | 'emerald' | 'sky' | 'indigo' | 'teal';
}

export interface EarnedBadgeRecord {
  id: BadgeId;
  earnedAt: number;
  earnedMonth: string; // YYYY-MM
  earnedBy: string;
  detail: string;
}

export interface GamificationState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  unlockedBadges: BadgeId[];
  badgeRecords: Record<string, EarnedBadgeRecord>;
  monthlyTrophies: EarnedBadgeRecord[];
}

export interface AppAlert {
  id: string;
  severity: 'danger' | 'warning' | 'info';
  title: string;
  message: string;
  actionTab?: AppTab;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'error';
}

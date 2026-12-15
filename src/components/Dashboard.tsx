import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarClock,
  ChevronRight,
  Flame,
  PiggyBank,
  Sparkles,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import React from 'react';
import { AVATAR_PRESETS, computeLevel } from '../constants/defaults';
import {
  AppTab,
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  GamificationState,
  RecurringExpense,
  UserProfile,
} from '../types/expense';
import {
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
  getStartOfWeekISO,
  getTodayISO,
} from '../utils/formatters';
import { BudgetCard } from './BudgetCard';
import { CategoryChart } from './CategoryChart';
import { ExpenseList } from './ExpenseList';
import { WeeklyBarChart } from './WeeklyBarChart';

interface DashboardProps {
  profile: UserProfile;
  expenses: Expense[];
  categories: Category[];
  budget: BudgetConfig;
  gamification: GamificationState;
  currencyCode: CurrencyCode;
  hasSampleData: boolean;
  dueRecurringCount: number;
  pendingRecurring: RecurringExpense[];
  onClearSampleData: () => void;
  onApplyDueRecurring: () => void;
  onNavigate: (tab: AppTab) => void;
  onQuickAdd: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
}

/**
 * StudentSpend Dashboard styled with the purple-gradient hero card,
 * soft rounded summary cards, dark insight/streak bar, and vibrant charts.
 */
export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  expenses,
  categories,
  budget,
  gamification,
  currencyCode,
  hasSampleData,
  dueRecurringCount,
  onClearSampleData,
  onApplyDueRecurring,
  onNavigate,
  onQuickAdd,
  onEditExpense,
  onDeleteExpense,
}) => {
  const todayISO = getTodayISO();
  const weekStartISO = getStartOfWeekISO();
  const currentMonthKey = getMonthKey();
  const monthLabel = formatMonthLabel(currentMonthKey);

  const todayTotal = expenses
    .filter((e) => e.date === todayISO)
    .reduce((sum, e) => sum + e.amount, 0);

  const weekTotal = expenses
    .filter((e) => e.date >= weekStartISO && e.date <= todayISO)
    .reduce((sum, e) => sum + e.amount, 0);

  const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
  const monthTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingBudget = budget.monthlyLimit - monthTotal;

  const recentFive = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, 5);

  const monthByCat = new Map<string, number>();
  for (const e of monthExpenses) {
    monthByCat.set(e.categoryId, (monthByCat.get(e.categoryId) ?? 0) + e.amount);
  }
  const categoryWarnings = categories
    .map((cat) => {
      const limit = budget.categoryLimits[cat.id] ?? 0;
      const spent = monthByCat.get(cat.id) ?? 0;
      if (limit <= 0) return null;
      const pct = Math.round((spent / limit) * 100);
      if (pct < 75) return null;
      return { name: cat.name, pct };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const overallPct =
    budget.monthlyLimit > 0 ? Math.round((monthTotal / budget.monthlyLimit) * 100) : 0;

  const initials =
    profile.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'ST';
  const avatarPreset =
    AVATAR_PRESETS.find((a) => a.id === profile.avatarId) ?? AVATAR_PRESETS[0];
  const levelInfo = computeLevel(gamification.xp);

  return (
    <div className="space-y-5">
      {/* Purple Gradient Hero Card (matching reference Screen 1) */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#A78BFA] p-5 sm:p-6 text-white shadow-xl shadow-violet-500/20">
        {/* Top Row: Avatar + Name, Month Label, Streak Chip */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-2.5 text-left group min-w-0"
          >
            <div
              className={`w-11 h-11 rounded-full bg-gradient-to-br ${avatarPreset.bg} border-2 border-white/70 flex items-center justify-center text-sm font-bold text-white shadow-sm shrink-0`}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate group-hover:underline">
                Hi, {profile.name}
              </p>
              <p className="text-[11px] text-purple-100/90 truncate">
                {profile.institution}
              </p>
            </div>
          </button>

          <span className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold text-white">
            {monthLabel}
          </span>

          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-xs font-bold text-white transition-colors shrink-0"
            title="View streak, badges, and games"
          >
            <Flame className="w-4 h-4 text-amber-300" />
            <span className="tabular-nums">{gamification.currentStreak}d streak</span>
          </button>
        </div>

        {/* Hero Balance Display */}
        <div className="mt-6 mb-2 text-center">
          <p className="text-xs font-medium text-purple-100">
            {budget.monthlyLimit > 0 ? 'Budget Remaining' : 'Spent This Month'}
          </p>
          <p className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
            {budget.monthlyLimit > 0
              ? formatCurrency(remainingBudget, currencyCode)
              : formatCurrency(monthTotal, currencyCode)}
          </p>
          <div className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-purple-50 tabular-nums">
            <span>
              Spent {formatCurrency(monthTotal, currencyCode)} of{' '}
              {formatCurrency(budget.monthlyLimit, currencyCode)}
            </span>
          </div>
        </div>
      </div>

      {/* Sample Data / Recurring / Budget Warning Banners */}
      {hasSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-900/70 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-violet-900 dark:text-violet-200">
            <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <span>
              Sample student expenses are loaded so you can explore the charts.
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSampleData}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-50 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Clear sample data
          </button>
        </div>
      )}

      {dueRecurringCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900/70 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-sky-900 dark:text-sky-200">
            <CalendarClock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>
              {dueRecurringCount} recurring monthly {dueRecurringCount === 1 ? 'bill is' : 'bills are'} due.
            </span>
          </div>
          <button
            type="button"
            onClick={onApplyDueRecurring}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            Log for this month
          </button>
        </div>
      )}

      {(overallPct >= 75 || categoryWarnings.length > 0) && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            overallPct >= 100 || categoryWarnings.some((w) => w.pct >= 100)
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/70 text-rose-900 dark:text-rose-200'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/70 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {overallPct >= 100
                ? `Monthly budget exceeded (${overallPct}% used).`
                : overallPct >= 75
                ? `You have used ${overallPct}% of your monthly budget.`
                : `${categoryWarnings[0].name} is at ${categoryWarnings[0].pct}% of its limit.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="text-xs font-bold underline hover:no-underline whitespace-nowrap"
          >
            Review limits
          </button>
        </div>
      )}

      {/* "Your Money" 4-Card Summary Grid */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Your Money
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Details
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-slate-800/60 p-4 border border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
              <Wallet className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Today&apos;s Spend
            </p>
            <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
              {formatCurrency(todayTotal, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-slate-800/60 p-4 border border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-3">
              <Calendar className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              This Week
            </p>
            <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
              {formatCurrency(weekTotal, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-slate-800/60 p-4 border border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/70 text-orange-600 dark:text-orange-400 flex items-center justify-center mb-3">
              <TrendingDown className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              This Month
            </p>
            <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
              {formatCurrency(monthTotal, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-slate-800/60 p-4 border border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <PiggyBank className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Budget Left
            </p>
            <p
              className={`mt-1 text-lg sm:text-xl font-bold tabular-nums truncate ${
                remainingBudget < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrency(remainingBudget, currencyCode)}
            </p>
          </div>
        </div>

        {/* Obsidian Action Bar (matching "Your insight is ready" bar in Screen 1) */}
        <button
          type="button"
          onClick={() => onNavigate('games')}
          className="w-full min-h-[52px] rounded-2xl bg-slate-950 dark:bg-slate-800 hover:bg-slate-900 dark:hover:bg-slate-700 text-white px-4 py-3 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold truncate">
              Lv.{levelInfo.level} {levelInfo.title} · {gamification.xp} XP · {gamification.unlockedBadges.length} badges
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 shrink-0">
            Play &amp; Earn
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      </section>

      {/* Monthly Budget Progress Bar */}
      <BudgetCard
        spent={monthTotal}
        limit={budget.monthlyLimit}
        currencyCode={currencyCode}
        onEditBudget={() => onNavigate('budget')}
      />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CategoryChart
          expenses={monthExpenses}
          categories={categories}
          currencyCode={currencyCode}
        />
        <WeeklyBarChart expenses={expenses} currencyCode={currencyCode} />
      </div>

      {/* Recent 5 Transactions */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Transactions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your latest 5 entries
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-violet-50 dark:bg-violet-950/60 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 transition-colors"
          >
            View all
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <ExpenseList
          expenses={recentFive}
          categories={categories}
          currencyCode={currencyCode}
          onEdit={onEditExpense}
          onDelete={onDeleteExpense}
          onQuickAdd={onQuickAdd}
        />
      </div>
    </div>
  );
};

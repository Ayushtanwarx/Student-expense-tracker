import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CalendarClock,
  ChevronRight,
  Flame,
  PiggyBank,
  Plus,
  Sparkles,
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
  IncomeEntry,
  RecurringExpense,
  UserProfile,
} from '../types/expense';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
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
  incomes: IncomeEntry[];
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
  onQuickAdd: (mode?: 'expense' | 'income') => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
}

/**
 * StudentSpend Home Dashboard:
 * - Purple gradient Wallet Balance hero card with "+ Add Money" button
 * - "Your Money" 4-card grid: Wallet Inward (+), Today's Spend, This Month Spend, Budget Left
 * - Obsidian Streak & XP action bar
 * - Monthly budget progress bar, Doughnut & 7-day Bar charts, and Recent Activity
 */
export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  expenses,
  incomes,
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

  // Live Wallet Balance = Total Inward Money - Total Expenses
  const totalInward = incomes.reduce((sum, inc) => sum + inc.amount, 0);
  const totalOutward = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const walletBalance = totalInward - totalOutward;

  const todayTotal = expenses
    .filter((e) => e.date === todayISO)
    .reduce((sum, e) => sum + e.amount, 0);

  const weekTotal = expenses
    .filter((e) => e.date >= weekStartISO && e.date <= todayISO)
    .reduce((sum, e) => sum + e.amount, 0);

  const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
  const monthTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthInward = incomes
    .filter((i) => i.date.startsWith(currentMonthKey))
    .reduce((sum, i) => sum + i.amount, 0);

  const remainingBudget = budget.monthlyLimit - monthTotal;

  const recentFive = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, 5);

  const recentIncomes = [...incomes]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, 2);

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
      {/* Purple Gradient Wallet Hero Card */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#A78BFA] p-5 sm:p-6 text-white shadow-xl shadow-violet-500/20">
        {/* Top Row: Avatar + Name, Month Label, Streak Chip */}
        <div className="flex items-center justify-between gap-2">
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
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-xs font-bold text-white transition-colors shrink-0"
            title="View streak, badges, and games"
          >
            <Flame className="w-4 h-4 text-amber-300" />
            <span className="tabular-nums">{gamification.currentStreak}d</span>
          </button>
        </div>

        {/* Hero Wallet Balance Display */}
        <div className="mt-5 mb-2 text-center">
          <p className="text-xs font-medium text-purple-100">
            Wallet Balance Left
          </p>
          <p className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
            {formatCurrency(walletBalance, currencyCode)}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onQuickAdd('income')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-violet-700 hover:bg-purple-50 text-xs font-bold shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Money
            </button>
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-purple-50 tabular-nums">
              Week spend: {formatCurrency(weekTotal, currencyCode)}
            </span>
          </div>
        </div>
      </div>

      {/* Sample Data / Recurring / Budget Warning Banners */}
      {hasSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-violet-50 border border-violet-200 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-violet-900">
            <Sparkles className="w-4 h-4 text-violet-600 shrink-0" />
            <span>
              Sample wallet money &amp; student expenses are loaded so you can explore right away.
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSampleData}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-violet-200 text-xs font-semibold text-violet-700 hover:bg-violet-50 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Clear sample data
          </button>
        </div>
      )}

      {dueRecurringCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-sky-900">
            <CalendarClock className="w-4 h-4 text-sky-600 shrink-0" />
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
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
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

      {/* "Your Money" 4-Card Summary Grid (Income/Inward + Expenses + Today + Budget Left) */}
      <section className="rounded-3xl bg-white border border-slate-200/80 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Your Money</h2>
          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
          >
            Details
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#F8F9FC] p-4 border border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Inward (Month)</p>
            <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-emerald-600 truncate">
              +{formatCurrency(monthInward, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] p-4 border border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Spent (Month)</p>
            <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 truncate">
              {formatCurrency(monthTotal, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] p-4 border border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center mb-3">
              <Calendar className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Today&apos;s Spend</p>
            <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 truncate">
              {formatCurrency(todayTotal, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] p-4 border border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center mb-3">
              <PiggyBank className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-500">Budget Left</p>
            <p
              className={`mt-1 text-lg sm:text-xl font-bold tabular-nums truncate ${
                remainingBudget < 0 ? 'text-rose-600' : 'text-violet-700'
              }`}
            >
              {formatCurrency(remainingBudget, currencyCode)}
            </p>
          </div>
        </div>

        {/* Obsidian Streak & Games Bar */}
        <button
          type="button"
          onClick={() => onNavigate('games')}
          className="w-full min-h-[52px] rounded-2xl bg-slate-950 hover:bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-3 transition-colors"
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

      {/* Recent Inward Money Top-ups (if any) */}
      {recentIncomes.length > 0 && (
        <div className="rounded-3xl bg-white border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Money Added</h3>
              <p className="text-xs text-slate-500">Inward wallet top-ups</p>
            </div>
            <button
              type="button"
              onClick={() => onQuickAdd('income')}
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add money
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentIncomes.map((inc) => (
              <div
                key={inc.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {inc.note || `From ${inc.source}`}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {inc.source} · {inc.paymentMethod} · {formatShortDate(inc.date)}
                    </p>
                  </div>
                </div>
                <span className="text-sm sm:text-base font-bold tabular-nums text-emerald-600 shrink-0">
                  +{formatCurrency(inc.amount, currencyCode)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent 5 Expenses */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Expenses</h3>
            <p className="text-xs text-slate-500">Automatically deducted from wallet</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-violet-50 text-xs font-semibold text-violet-700 hover:bg-violet-100 transition-colors"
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
          onQuickAdd={() => onQuickAdd('expense')}
        />
      </div>
    </div>
  );
};

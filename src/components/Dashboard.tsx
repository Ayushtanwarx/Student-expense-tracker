import { AlertTriangle, ArrowRight, CalendarClock, Sparkles, X } from 'lucide-react';
import React from 'react';
import {
  AppTab,
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  RecurringExpense,
} from '../types/expense';
import {
  formatCurrency,
  getMonthKey,
  getStartOfWeekISO,
  getTodayISO,
} from '../utils/formatters';
import { BudgetCard } from './BudgetCard';
import { CategoryChart } from './CategoryChart';
import { ExpenseList } from './ExpenseList';
import { WeeklyBarChart } from './WeeklyBarChart';

interface DashboardProps {
  expenses: Expense[];
  categories: Category[];
  budget: BudgetConfig;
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
 * StudentSpend Home Dashboard:
 * - 4 KPI cards: Today, This Week, This Month, Budget Remaining
 * - Monthly budget progress bar (yellow >= 75%, red >= 100%)
 * - Budget & category limit warnings
 * - Doughnut chart (current month categories) & Bar chart (last 7 days)
 * - Last 5 transactions
 */
export const Dashboard: React.FC<DashboardProps> = ({
  expenses,
  categories,
  budget,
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

  // Check category limit warnings (>= 75%)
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
      return { name: cat.name, pct, spent, limit };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const overallPct =
    budget.monthlyLimit > 0 ? Math.round((monthTotal / budget.monthlyLimit) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Sample Data Banner */}
      {hasSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/70 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-indigo-900 dark:text-indigo-200">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              Viewing sample student expenses so you can explore the charts right away.
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSampleData}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Clear sample data
          </button>
        </div>
      )}

      {/* Pending Recurring Expenses Prompt */}
      {dueRecurringCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/70 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-teal-900 dark:text-teal-200">
            <CalendarClock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              You have {dueRecurringCount} recurring {dueRecurringCount === 1 ? 'expense' : 'expenses'} due this month.
            </span>
          </div>
          <button
            type="button"
            onClick={onApplyDueRecurring}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            Log for this month
          </button>
        </div>
      )}

      {/* Budget / Category Limit Warning Banner */}
      {(overallPct >= 75 || categoryWarnings.length > 0) && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            overallPct >= 100 || categoryWarnings.some((w) => w.pct >= 100)
              ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/70 text-rose-900 dark:text-rose-200'
              : 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/70 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {overallPct >= 100
                ? `Monthly budget exceeded (${overallPct}% used).`
                : overallPct >= 75
                ? `You have used ${overallPct}% of your monthly budget.`
                : `${categoryWarnings[0].name} is at ${categoryWarnings[0].pct}% of its monthly limit.`}
              {categoryWarnings.length > 0 && overallPct >= 75
                ? ` Also watch ${categoryWarnings.map((w) => `${w.name} (${w.pct}%)`).join(', ')}.`
                : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="text-xs font-semibold underline hover:no-underline whitespace-nowrap"
          >
            Review limits
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today&apos;s Spending
          </p>
          <p className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
            {formatCurrency(todayTotal, currencyCode)}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {expenses.filter((e) => e.date === todayISO).length} entries today
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            This Week
          </p>
          <p className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
            {formatCurrency(weekTotal, currencyCode)}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Monday to today
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            This Month
          </p>
          <p className="mt-2 text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
            {formatCurrency(monthTotal, currencyCode)}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {monthExpenses.length} transactions
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Budget Remaining
          </p>
          <p
            className={`mt-2 text-xl sm:text-2xl font-bold tabular-nums truncate ${
              remainingBudget < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {budget.monthlyLimit > 0
              ? formatCurrency(remainingBudget, currencyCode)
              : 'Not set'}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {budget.monthlyLimit > 0
              ? `of ${formatCurrency(budget.monthlyLimit, currencyCode)} limit`
              : 'Set in Budget tab'}
          </p>
        </div>
      </div>

      {/* Monthly Budget Progress Bar */}
      <BudgetCard
        spent={monthTotal}
        limit={budget.monthlyLimit}
        currencyCode={currencyCode}
        onEditBudget={() => onNavigate('budget')}
      />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <CategoryChart
          expenses={monthExpenses}
          categories={categories}
          currencyCode={currencyCode}
        />
        <WeeklyBarChart expenses={expenses} currencyCode={currencyCode} />
      </div>

      {/* Last 5 Transactions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Transactions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your latest 5 entries
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline px-2"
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
